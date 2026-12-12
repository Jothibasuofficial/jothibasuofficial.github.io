/**
 * Simulation: the DOM-free, deterministic SRE engine.
 *
 *   const sim = new Simulation({ seed: 42, scenario: 'surge' });
 *   sim.on('log', (e) => ...);  sim.start();  sim.tick(dt);  sim.run('autoScale');
 *
 * Model, per fixed step h (rules.step seconds):
 *   1. Global demand = base + growth*t + amplitude*sin(omega*t) + noise*rng() + spikes.
 *   2. Demand is split across the non-vault regions: evenly (round-robin) or, while the
 *      Predictive Load Balancer runs, in proportion to each region's free headroom.
 *      Each region multiplies its share by its demand multiplier; edge caching removes a fraction.
 *   3. Each node serves up to its effective capacity, queues up to `queueSeconds` of capacity
 *      and drops the rest. Queueing delay follows Little's law: wait = queue / service rate.
 *      Sustained overload degrades effective capacity (up to degradeMax); headroom heals it.
 *   4. While the DR vault route is active, 95% of the overflow is replayed to the vault.
 *   5. Dropped req/s above dropThreshold burns cluster health; otherwise it regenerates.
 *   6. Every whole second: passive income, HQ hints, the win check.
 *
 * Events: reset, phase, tick, sample, second, log, hint, target, command, denied,
 *         effect, incident, spike, end.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.Simulation', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const { clamp, rng } = JB.require('math');
    const NS = 'pg.devopsTycoon.';

    const LEVEL = { ok: 'ok', info: 'info', warn: 'warn', err: 'err', hq: 'hq', sys: 'sys' };
    const HEALTH_BANDS = [75, 50, 25];

    class Simulation extends Emitter {
      constructor(opts) {
        super();
        const o = opts || {};
        this.regions = o.regions || JB.require(NS + 'regions');
        this.commands = o.commands || JB.require(NS + 'commands');
        const sc = o.scenarios || JB.require(NS + 'scenarios');
        this.scenarios = sc.list;
        this.baseRules = Object.assign({}, sc.rules, o.rules);
        this.seed = o.seed == null ? 1 : o.seed >>> 0;
        this.scenario = this.scenarios[0];
        this.reset(o.scenario || this.scenarios[0].id);
      }

      /* ------------------------------------------------------------ lifecycle */

      reset(scenarioId, seed) {
        if (seed != null) this.seed = seed >>> 0;
        const found = this.scenarios.find((s) => s.id === (scenarioId || this.scenario.id));
        if (!found) throw new RangeError('Unknown scenario "' + scenarioId + '"');
        this.scenario = found;
        this.rules = Object.assign({}, this.baseRules, found.rules);
        this.rand = rng(this.seed);
        this.phase = 'briefing';
        this.elapsed = 0;
        this._acc = 0;
        this._sampleAcc = 0;
        this.budget = this.rules.startBudget;
        this.health = 100;
        this.target = null;
        this.traffic = 0;
        this.demand = 0;
        this.dropped = 0;
        this.served = 0;
        this.latency = 0;
        this.load = 0;
        this.loss = 0;
        this.capacity = 0;
        this.nodes = this.regions.map((r) => ({
          id: r.id, region: r, capacity: r.capacity, inflow: 0, backlog: 0, served: 0, overflow: 0,
          utilization: 0, demand: 0, latency: r.rtt, degradation: 0, cachedFor: 0, scaled: 0,
          dropping: false, saturated: false, calm: 0, spark: [],
        }));
        this.effects = { routeDharmapuri: 0, aiBalancer: 0 };
        this.cooldowns = {};
        this.spikes = [];
        this._schedule = (found.spikes || []).slice().sort((a, b) => a.at - b.at);
        this.history = { traffic: [], dropped: [], capacity: [] };
        this.hintsShown = new Set();
        this.lessonsShown = new Set();
        this.healthBand = HEALTH_BANDS.length;
        this.stats = { earned: 0, spent: 0, servedTotal: 0, droppedTotal: 0, shed: 0, peakTraffic: 0, commands: 0, minHealth: 100 };
        this.result = null;
        this._recompute();
        this.emit('reset', this);
        return this;
      }

      get uptime() { return Math.floor(this.elapsed); }
      get goal() { return this.scenario.goal; }
      get running() { return this.phase === 'running'; }
      get ended() { return this.phase === 'won' || this.phase === 'lost'; }
      get sampleProgress() { return clamp(this._sampleAcc / this.rules.sampleEvery, 0, 1); }

      start() {
        if (this.phase !== 'briefing') return false;
        this._setPhase('running');
        this.log('sys', '[SYSTEM] Command center online. Scenario: ' + this.scenario.name + (this.goal ? ' (survive ' + this.goal + 's).' : ' (endless).'));
        return true;
      }
      pause() { if (this.phase !== 'running') return false; this._setPhase('paused'); return true; }
      resume() { if (this.phase !== 'paused') return false; this._setPhase('running'); return true; }
      togglePause() { return this.phase === 'running' ? this.pause() : this.resume(); }

      _setPhase(p) {
        const prev = this.phase;
        this.phase = p;
        this.emit('phase', { phase: p, prev });
      }

      /* ------------------------------------------------------------ time */

      /** Advance by a real frame delta (seconds). Runs whole fixed steps; emits one 'tick'. */
      tick(dt) {
        if (this.phase !== 'running') return 0;
        this._acc += Math.min(Math.max(0, dt || 0), 0.25);
        const h = this.rules.step;
        let n = 0;
        while (this._acc >= h - 1e-9 && this.phase === 'running') { this._acc -= h; this._step(h); n++; }
        this.emit('tick', this);
        return n;
      }

      /** Fast-forward `seconds` of simulated time (tests, fast-forward). Stops early if the run ends. */
      advance(seconds) {
        if (this.phase !== 'running') return 0;
        const h = this.rules.step;
        const steps = Math.round(seconds / h);
        let n = 0;
        for (; n < steps && this.phase === 'running'; n++) this._step(h);
        this.emit('tick', this);
        return n;
      }

      _step(h) {
        const R = this.rules;
        const prevSec = Math.floor(this.elapsed + 1e-9);
        this.elapsed = Math.round((this.elapsed + h) * 1e6) / 1e6;
        const t = this.elapsed;

        this._timers(h);
        while (this._schedule.length && this._schedule[0].at <= t) this._addSpike(this._schedule.shift(), 'scheduled');

        /* 1. global demand */
        const tr = this.scenario.traffic;
        const organic = tr.base + tr.growth * t + tr.amplitude * Math.sin(tr.omega * t) + this.rand() * tr.noise;
        let globalSpike = 0;
        const regional = {};
        this.spikes = this.spikes.filter((s) => {
          if (t >= s.start + s.duration) { this.emit('spike', { spike: s, on: false }); return false; }
          const e = Simulation.envelope(t - s.start, s.duration);
          if (s.region) regional[s.region] = (regional[s.region] || 0) + s.amount * e;
          else globalSpike += s.amount * e;
          return true;
        });
        this.traffic = Math.max(0, organic + globalSpike);

        /* 2. distribution */
        const active = this.nodes.filter((n) => !n.region.vault);
        const vault = this.nodes.find((n) => n.region.vault);
        const shares = this.shares(active);
        const cache = this.commands.byId.caching;
        let overflow = 0;
        active.forEach((n, i) => {
          let r = this.traffic * shares[i] * n.region.multiplier + (regional[n.id] || 0);
          if (n.cachedFor > 0) r *= 1 - cache.reduction;
          this._serve(n, r, h);
          overflow += n.overflow;
        });

        /* 4. DR vault */
        let rerouted = 0;
        if (vault) {
          let vr = regional[vault.id] || 0;
          if (this.effects.routeDharmapuri > 0) { rerouted = overflow * this.commands.byId.routeDharmapuri.share; vr += rerouted * vault.region.multiplier; }
          this._serve(vault, vr, h);
        }
        this.dropped = Math.max(0, overflow - rerouted + (vault ? vault.overflow : 0));

        /* 5. health */
        this.health = clamp(this.health + (this.dropped > R.dropThreshold ? -R.healthDecay : R.healthRegen) * h, 0, 100);
        this.stats.minHealth = Math.min(this.stats.minHealth, this.health);
        this._healthAlerts();
        this._incidents(h);

        this._recompute();
        this.stats.servedTotal += this.served * h;
        this.stats.droppedTotal += this.dropped * h;
        this.stats.peakTraffic = Math.max(this.stats.peakTraffic, this.traffic);

        this._sampleAcc += h;
        if (this._sampleAcc >= R.sampleEvery - 1e-9) { this._sampleAcc -= R.sampleEvery; this._sample(); }

        /* 6. whole seconds */
        const sec = Math.floor(t + 1e-9);
        if (sec > prevSec) {
          const income = R.incomePerSec * (sec - prevSec);
          this.budget += income;
          this.stats.earned += income;
          this._hints(sec);
          this.emit('second', sec);
        }

        if (this.health <= 0) this._end(false);
        else if (this.goal && sec >= this.goal) this._end(true);
      }

      /** Trapezoid envelope so spikes ramp in and out over 1 s instead of stepping. */
      static envelope(age, duration) {
        const ramp = Math.min(1, duration / 2);
        return clamp(Math.min(age / ramp, (duration - age) / ramp), 0, 1);
      }

      /** Fraction of global demand each active node receives. */
      shares(active) {
        if (this.effects.aiBalancer > 0) {
          // Predictive: weight by free headroom, divided by the regional multiplier the node will apply.
          const W = this.rules.queueSeconds;
          const w = active.map((n) => Math.max(0, this.effective(n) - n.backlog / W) / n.region.multiplier);
          const sum = w.reduce((a, b) => a + b, 0);
          if (sum > 0) return w.map((x) => x / sum);
        }
        return active.map(() => 1 / active.length);
      }

      effective(n) { return n.capacity * (1 - n.degradation); }

      /** Serve, queue and drop for one node over h seconds at r req/s. */
      _serve(n, r, h) {
        const R = this.rules;
        // Overload in the previous step degrades throughput (retry storms, GC pressure); headroom heals it.
        n.degradation = n.saturated
          ? Math.min(R.degradeMax, n.degradation + R.degradeRate * h)
          : Math.max(0, n.degradation - R.healRate * n.region.recovery * h);
        const cap = this.effective(n);
        const limit = cap * R.queueSeconds;
        const arriving = r * h;
        const capStep = cap * h;
        const servedNew = Math.min(arriving, capStep);
        const drained = Math.min(n.backlog, (capStep - servedNew) * n.region.recovery);
        n.backlog -= drained;
        const excess = arriving - servedNew;
        const queued = Math.min(excess, Math.max(0, limit - n.backlog));
        n.backlog += queued;
        if (n.backlog > limit) n.backlog = limit;
        n.inflow = r;
        n.served = (servedNew + drained) / h;
        n.overflow = (excess - queued) / h;
        n.demand = cap > 0 ? r / cap : 0;
        n.utilization = n.backlog > 1e-6 ? 1 : clamp(n.demand, 0, 1);
        n.latency = n.region.rtt + (cap > 0 ? (n.backlog / cap) * 1000 : 0);
        n.saturated = n.overflow > 0 || n.backlog >= limit * 0.98;
      }

      _recompute() {
        const active = this.nodes.filter((n) => !n.region.vault);
        const capSum = active.reduce((s, n) => s + this.effective(n), 0);
        this.capacity = capSum;
        this.demand = this.nodes.reduce((s, n) => s + n.inflow, 0);
        this.served = this.nodes.reduce((s, n) => s + n.served, 0);
        this.load = capSum > 0 ? active.reduce((s, n) => s + n.inflow, 0) / capSum : 0;
        this.loss = this.demand > 0 ? clamp(this.dropped / this.demand, 0, 1) : 0;
        const weighted = this.nodes.reduce((s, n) => s + n.latency * n.inflow, 0);
        this.latency = this.demand > 0 ? weighted / this.demand : active.reduce((s, n) => s + n.region.rtt, 0) / (active.length || 1);
      }

      _sample() {
        const R = this.rules;
        const push = (arr, v, max) => { arr.push(v); if (arr.length > max) arr.shift(); };
        push(this.history.traffic, this.traffic, R.historySize);
        push(this.history.dropped, this.dropped, R.historySize);
        push(this.history.capacity, this.capacity, R.historySize);
        this.nodes.forEach((n) => push(n.spark, clamp(n.demand, 0, 1.5), R.sparkSize));
        this.emit('sample', this);
      }

      _timers(h) {
        Object.keys(this.cooldowns).forEach((k) => { this.cooldowns[k] = Math.max(0, this.cooldowns[k] - h); });
        this.nodes.forEach((n) => {
          if (n.cachedFor > 0) {
            n.cachedFor = Math.max(0, n.cachedFor - h);
            if (n.cachedFor === 0) { this.log('sys', '[EDGE] Caching layer expired on ' + n.region.name + '.'); this.emit('effect', { id: 'caching', node: n.id, on: false }); }
          }
        });
        const msgs = { routeDharmapuri: '[GLOBAL] DR Vault routing ended.', aiBalancer: '[SYSTEM] Predictive AI Balancer offline.' };
        Object.keys(this.effects).forEach((k) => {
          if (this.effects[k] > 0) {
            this.effects[k] = Math.max(0, this.effects[k] - h);
            if (this.effects[k] === 0) { this.log('sys', msgs[k]); this.emit('effect', { id: k, on: false }); }
          }
        });
      }

      _hints(sec) {
        (this.scenario.hints || []).forEach((hnt) => {
          if (hnt.at === sec && !this.hintsShown.has(hnt.id)) {
            this.hintsShown.add(hnt.id);
            this.log('hq', 'HQ COMMS: ' + hnt.text);
            this.emit('hint', hnt);
          }
        });
      }

      _healthAlerts() {
        let band = HEALTH_BANDS.length;
        HEALTH_BANDS.forEach((b, i) => { if (this.health < b && band > i) band = i; });
        if (band < this.healthBand) this.log(band === 2 ? 'err' : 'warn', '[ALERT] Cluster health below ' + HEALTH_BANDS[band] + '%.');
        this.healthBand = band;
      }

      _incidents(h) {
        this.nodes.forEach((n) => {
          if (n.overflow > 1) {
            n.calm = 0;
            if (!n.dropping) {
              n.dropping = true;
              this.log('err', '[INCIDENT] ' + n.region.name + ' saturated: dropping ' + Math.round(n.overflow).toLocaleString('en-US') + ' req/s.');
              this.emit('incident', { node: n.id, on: true });
            }
          } else if (n.dropping) {
            n.calm += h;
            if (n.calm >= this.rules.calmSeconds) {
              n.dropping = false;
              this.log('ok', '[RECOVERY] ' + n.region.name + ' back within capacity.');
              this.emit('incident', { node: n.id, on: false });
            }
          }
        });
      }

      _addSpike(def, source) {
        const s = { start: this.elapsed, duration: def.duration, amount: def.amount, region: def.region || null, label: def.label || 'Traffic spike', source };
        this.spikes.push(s);
        const where = s.region ? this.node(s.region).region.name : 'all regions';
        this.log('warn', '[TRAFFIC] ' + s.label + ': +' + s.amount.toLocaleString('en-US') + ' req/s on ' + where + ' for ' + s.duration + 's.');
        this.emit('spike', { spike: s, on: true });
        return s;
      }

      _end(won) {
        const t = this.uptime;
        this.result = {
          won, uptime: t, scenario: this.scenario.id,
          title: won ? 'VICTORY: SYSTEM STABLE' : 'OUTAGE: CRITICAL FAILURE',
          body: won
            ? 'The global matrix has stabilized. You have successfully navigated the ' + this.scenario.name.toLowerCase() + ' with zero critical failures. Stability achieved.'
            : 'System backbone collapsed at ' + JB.require(NS + 'format').clock(t) + '. Distributed nodes have entered safe-mode lockdown.',
          stats: Object.assign({}, this.stats),
        };
        this.log(won ? 'ok' : 'err', won ? '[SYSTEM] Stability achieved at ' + JB.require(NS + 'format').clock(t) + '.' : '[OUTAGE] Cluster health exhausted. Safe-mode lockdown.');
        this._setPhase(won ? 'won' : 'lost');
        this.emit('end', this.result);
      }

      /* ------------------------------------------------------------ operator API */

      node(id) { return this.nodes.find((n) => n.id === id) || null; }

      /** Select a node as the command target; selecting it again (or null) releases it. */
      select(id) {
        if (id != null && !this.node(id)) throw new RangeError('Unknown node "' + id + '"');
        this.target = id == null || this.target === id ? null : id;
        this.emit('target', this.target);
        return this.target;
      }

      /** Remaining active time of a command's effect (caching reads the target, or the given node). */
      activeFor(id, nodeId) {
        if (id === 'caching') { const n = this.node(nodeId || this.target); return n ? n.cachedFor : 0; }
        return this.effects[id] || 0;
      }

      /** Why a command cannot run right now, or null. Same order of checks the original used. */
      check(id) {
        const c = this.commands.byId[id];
        if (!c) return { reason: 'unknown', message: 'Unknown command.' };
        if (this.phase === 'paused') return { reason: 'paused', message: 'Simulation paused. Resume to run commands.' };
        if (this.phase !== 'running') return { reason: 'idle', message: this.ended ? 'This run is over. Reboot the matrix to play again.' : 'Start the simulation first.' };
        if ((this.cooldowns[id] || 0) > 0) return { reason: 'cooldown', message: c.label + ' is cooling down (' + Math.ceil(this.cooldowns[id]) + 's).' };
        if (c.cost > 0 && this.budget < c.cost) return { reason: 'funds', message: 'INSUFFICIENT FUNDS.' };
        if (c.needsTarget && !this.target) return { reason: 'target', message: 'ERROR: Select a target node.' };
        if (c.duration && c.id !== 'spike' && this.activeFor(id) > 0) return { reason: 'active', message: c.label + ' is already active (' + Math.ceil(this.activeFor(id)) + 's left).' };
        return null;
      }

      /** Run a command. Returns { ok, reason?, message }. */
      run(id) {
        const c = this.commands.byId[id];
        const bad = this.check(id);
        if (bad) {
          if (bad.reason === 'funds') this.log('warn', bad.message);
          else if (bad.reason === 'target') this.log('err', bad.message);
          this.emit('denied', Object.assign({ id }, bad));
          return Object.assign({ ok: false }, bad);
        }
        const n = this.node(this.target);
        const name = n ? n.region.name : '';
        const fmt = (v) => Math.round(v).toLocaleString('en-US');
        let message;
        let level = 'info';
        this.budget -= c.cost;
        this.stats.spent += c.cost;
        switch (id) {
          case 'processJobs':
            this.budget += c.reward;
            this.stats.earned += c.reward;
            this._enqueue(n, c.load);
            message = '[REVENUE] $' + c.reward + ' earned via ' + name + '.';
            level = 'ok';
            break;
          case 'autoScale':
            n.capacity *= c.factor;
            n.scaled += 1;
            message = '[PROVISION] ' + name + ' capacity buffed to ' + fmt(n.capacity) + ' req/s.';
            break;
          case 'caching':
            n.cachedFor = c.duration;
            message = '[EDGE] Caching layer hot on ' + name + '.';
            level = 'ok';
            break;
          case 'flush': {
            const shed = n.backlog;
            this.stats.shed += shed;
            n.backlog = 0;
            n.degradation = 0;
            n.saturated = false;
            n.utilization = clamp(n.demand, 0, 1);
            n.latency = n.region.rtt;
            message = '[MAINTENANCE] Buffers purged on ' + name + ' (' + fmt(shed) + ' queued requests shed).';
            level = 'warn';
            break;
          }
          case 'routeDharmapuri':
            this.effects.routeDharmapuri = c.duration;
            message = '[GLOBAL] DR Vault absorbing overflow.';
            level = 'hq';
            break;
          case 'aiBalancer':
            this.effects.aiBalancer = c.duration;
            message = '[SYSTEM] Predictive AI Balancer Online.';
            break;
          case 'spike':
            this._addSpike({ duration: c.duration, amount: c.amount, region: n ? n.id : null, label: 'Chaos drill' }, 'manual');
            message = null;
            break;
          default:
            break;
        }
        if (c.cooldown) this.cooldowns[id] = c.cooldown;
        this.stats.commands += 1;
        if (message) this.log(level, message);
        if (!this.lessonsShown.has(id)) { this.lessonsShown.add(id); this.log('sys', 'Why it works: ' + c.lesson); }
        this._recompute();
        const result = { ok: true, id, node: n ? n.id : null, cost: c.cost, reward: c.reward || 0, message: message || c.label };
        this.emit('command', result);
        return result;
      }

      /** Add queued work to a node (batch jobs). Anything beyond the queue limit is dropped immediately. */
      _enqueue(n, amount) {
        const limit = this.effective(n) * this.rules.queueSeconds;
        const room = Math.max(0, limit - n.backlog);
        const take = Math.min(room, amount);
        n.backlog += take;
        this.stats.droppedTotal += amount - take;
        if (take > 0) n.utilization = 1;
      }

      /** Manual spike helper (the chaos command uses this; tests use it directly). */
      injectSpike(def) { return this._addSpike(Object.assign({ duration: 8, amount: 2500, label: 'Chaos drill' }, def), 'manual'); }

      log(level, text) {
        const entry = { level: LEVEL[level] || 'info', text, t: this.elapsed };
        this.emit('log', entry);
        return entry;
      }
    }

    Simulation.HEALTH_BANDS = HEALTH_BANDS;
    return Simulation;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
