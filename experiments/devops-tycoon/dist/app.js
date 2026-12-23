/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/regions.js ---- */
/**
 * Regions: the four edge clusters of the simulated network.
 * Single source of truth for capacities and per-region behaviour; the engine,
 * the node cards and the advisor all read from here.
 *
 *   capacity    requests per second one cluster can serve at 100% CPU
 *   multiplier  regional demand factor applied to the cluster's share of global traffic
 *               (Chennai sees a 2x regional peak; the vault only replays deduplicated overflow)
 *   recovery    how fast the cluster drains its queue and heals from overload (1 = baseline)
 *   rtt         round-trip time to the region in milliseconds, before any queueing delay
 *   vault       true for the disaster-recovery sink: it takes no regular traffic
 */
JB.module('pg.devopsTycoon.regions', () => {
  return Object.freeze([
    Object.freeze({ id: 'us-east', name: 'US-East (Virginia)', short: 'US-East', role: 'Primary edge', capacity: 1500, multiplier: 1, recovery: 1, rtt: 22, vault: false }),
    Object.freeze({ id: 'eu-west', name: 'EU-West (Frankfurt)', short: 'EU-West', role: 'Primary edge', capacity: 1200, multiplier: 1, recovery: 1, rtt: 28, vault: false }),
    Object.freeze({ id: 'in-chennai', name: 'IN-Chennai (Edge Hub)', short: 'IN-Chennai', role: 'Edge hub, 2x regional peak', capacity: 1000, multiplier: 2, recovery: 1.5, rtt: 34, vault: false }),
    Object.freeze({ id: 'in-dharmapuri', name: 'IN-Dharmapuri (DR Vault)', short: 'IN-Dharmapuri', role: 'Disaster-recovery sink', capacity: 4000, multiplier: 0.5, recovery: 1, rtt: 41, vault: true }),
  ]);
});

/* ---- js/data/commands.js ---- */
/**
 * Commands: every action the operator can run. The engine reads the numbers,
 * the command deck renders the copy, the shortcuts come from `key`.
 *
 *   cost        credits spent (0 = free)
 *   cooldown    seconds before the command can run again
 *   duration    seconds an effect stays active (caching, vault routing, balancer)
 *   needsTarget true when a node must be selected first
 *   tone        token used for the icon tile: success | accent | warning | accent-2 | info | danger
 *   log         [tag, level] used for the operations log line
 *   lesson      one-sentence explanation logged the first time the command runs
 */
JB.module('pg.devopsTycoon.commands', () => {
  const list = [
    {
      id: 'processJobs', group: 'revenue', label: 'Process Enterprise Batch', desc: 'Generate credits (+ load)', icon: 'fa-coins', tone: 'success', key: 'b',
      cost: 0, reward: 150, load: 300, cooldown: 2, needsTarget: true,
      lesson: 'Batch jobs share the same servers as live traffic: revenue now, queue pressure on the target node.',
    },
    {
      id: 'autoScale', group: 'infra', label: 'Auto-Scaling Node', desc: 'Permanent capacity +30%', icon: 'fa-maximize', tone: 'accent', key: 'a',
      cost: 400, factor: 1.3, cooldown: 0, needsTarget: true,
      lesson: 'Horizontal scale-out adds replicas behind the regional load balancer, raising the throughput ceiling for good.',
    },
    {
      id: 'caching', group: 'infra', label: 'Edge Caching Layer', desc: 'Cut node ingress 40% for 25s', icon: 'fa-bolt', tone: 'success', key: 'c',
      cost: 250, reduction: 0.4, duration: 25, cooldown: 0, needsTarget: true,
      lesson: 'A CDN or edge cache answers repeat requests itself, so cache hits never reach the origin servers.',
    },
    {
      id: 'flush', group: 'infra', label: 'Flush Buffers', desc: 'Purge queue + heal node (20s cd)', icon: 'fa-wind', tone: 'warning', key: 'f',
      cost: 100, cooldown: 20, needsTarget: true,
      lesson: 'Load shedding: dropping a stale queue and recycling degraded workers breaks an overload feedback loop (a metastable failure).',
    },
    {
      id: 'routeDharmapuri', group: 'infra', label: 'Dharmapuri DR Vault', desc: 'Global overflow sink (15s)', icon: 'fa-shield-halved', tone: 'accent-2', key: 'v',
      cost: 600, duration: 15, share: 0.95, cooldown: 0, needsTarget: false,
      lesson: 'Failover routing: requests a saturated region would drop are spilled to a standby site with spare capacity.',
    },
    {
      id: 'aiBalancer', group: 'infra', label: 'Predictive Load Balancer', desc: 'Auto-route to max headroom (40s)', icon: 'fa-brain', tone: 'info', key: 'l',
      cost: 800, duration: 40, cooldown: 0, needsTarget: false,
      lesson: 'Weighted least-load routing sends each region traffic in proportion to its free headroom instead of an even round-robin split.',
    },
    {
      id: 'spike', group: 'chaos', label: 'Inject Traffic Spike', desc: '+2,500 req/s · 8s · target or global', icon: 'fa-arrow-trend-up', tone: 'danger', key: 's',
      cost: 0, amount: 2500, duration: 8, cooldown: 12, needsTarget: false,
      lesson: 'Chaos engineering: rehearse a flash crowd on purpose so the real one is not the first time you see it.',
    },
  ];
  const groups = [
    { id: 'revenue', label: 'Revenue operations', icon: 'fa-sack-dollar' },
    { id: 'infra', label: 'Infrastructure command', icon: 'fa-screwdriver-wrench' },
    { id: 'chaos', label: 'Chaos engineering', icon: 'fa-flask' },
  ];
  const byId = {};
  list.forEach((c) => { byId[c.id] = Object.freeze(c); });
  return Object.freeze({ list: list.map((c) => byId[c.id]), byId: Object.freeze(byId), groups: Object.freeze(groups) });
});

/* ---- js/data/scenarios.js ---- */
/**
 * Scenarios + simulation rules. `rules` are the defaults; a scenario may
 * override any of them in its own `rules` object.
 *
 * Traffic model (requests per second arriving from users worldwide):
 *   base + growth * t + amplitude * sin(omega * t) + noise * random()   + scheduled spikes
 */
JB.module('pg.devopsTycoon.scenarios', () => {
  const rules = Object.freeze({
    step: 0.05,            // fixed simulation step (s): the engine is frame-rate independent
    startBudget: 1000,     // cloud credits at boot
    incomePerSec: 20,      // passive revenue while the system is up
    dropThreshold: 500,    // dropped req/s above which cluster health burns
    healthDecay: 4.8,      // health points lost per second while over the threshold
    healthRegen: 1.2,      // health points regained per second otherwise
    queueSeconds: 0.5,     // each node buffers this many seconds of its capacity
    degradeRate: 0.02,     // throughput lost per second of sustained overload...
    degradeMax: 0.4,       // ...up to this fraction (retry storms, GC pressure, pool exhaustion)
    healRate: 0.01,        // throughput regained per second once the node has headroom
    calmSeconds: 1.5,      // a node must stop dropping this long before it counts as recovered
    sampleEvery: 0.25,     // chart sample interval (s)
    historySize: 120,      // chart window = historySize * sampleEvery = 30 s
    sparkSize: 40,         // per-node sparkline samples
  });

  const surgeHints = [
    { id: 'h1', at: 5, text: "SRE: We need capital. Target a node and 'Process Enterprise Batch' to earn $150 credits." },
    { id: 'h2', at: 12, text: "SPIKE ALERT: Target IN-Chennai and 'Auto-Scale' immediately. Its 2x peak will crush us otherwise." },
    { id: 'h3', at: 32, text: "PEAK CREST: Traffic hitting critical mass. Engage the 'Predictive AI Balancer' to save EU-West and US-East." },
    { id: 'h4', at: 60, text: "MID-GAME STABILITY: Good work. Keep generating revenue. If health drops below 90%, use 'Flush Buffers' on your red nodes." },
    { id: 'h5', at: 100, text: "FINAL STRETCH: 20 seconds to system stability. Don't let the matrix collapse now!" },
  ];

  const list = [
    {
      id: 'surge', name: 'Peak Surge', icon: 'fa-wave-square', goal: 120,
      blurb: 'The original campaign: a rising sine-wave surge for 120 s, with HQ calling the plays.',
      traffic: { base: 2000, growth: 10, amplitude: 1200, omega: 1.2, noise: 500 },
      hints: surgeHints, spikes: [], rules: {},
    },
    {
      id: 'flash', name: 'Flash Crowd', icon: 'fa-bolt-lightning', goal: 120,
      blurb: 'Steadier baseline, but four scheduled flash crowds hit specific regions. Pre-scale before they land.',
      traffic: { base: 2100, growth: 6, amplitude: 500, omega: 0.6, noise: 300 },
      hints: [
        { id: 'f1', at: 3, text: 'HQ: Marketing has four launches scheduled. Flash crowds arrive in seconds; capacity takes money. Bank credits early.' },
        { id: 'f2', at: 16, text: 'HQ: Frankfurt product launch in 4 seconds. Pre-scale or cache EU-West now.' },
        { id: 'f3', at: 70, text: "HQ: The cricket final starts soon. IN-Chennai's 2x regional peak will double whatever it is sent." },
      ],
      spikes: [
        { at: 20, duration: 10, amount: 2200, region: 'eu-west', label: 'Product launch in Frankfurt' },
        { at: 45, duration: 10, amount: 3000, region: null, label: 'Global push notification' },
        { at: 75, duration: 14, amount: 1400, region: 'in-chennai', label: 'Cricket final streaming in Chennai' },
        { at: 100, duration: 8, amount: 3500, region: null, label: 'Viral post, every region' },
      ],
      rules: {},
    },
    {
      id: 'sandbox', name: 'Sandbox', icon: 'fa-infinity', goal: null,
      blurb: 'No clock and a bigger budget. Inject spikes, try every command, and watch how queues and drops respond.',
      traffic: { base: 2000, growth: 0, amplitude: 1200, omega: 1.2, noise: 500 },
      hints: [], spikes: [], rules: { startBudget: 5000 },
    },
  ];
  return Object.freeze({ rules, list: Object.freeze(list), byId: (id) => list.find((s) => s.id === id) || null });
});

/* ---- js/core/format.js ---- */
/**
 * Formatting helpers shared by the engine's log lines and the UI readouts. Pure.
 */
JB.module('pg.devopsTycoon.format', (JB) => {
  const { pad, formatNumber } = JB.require('math');

  /** Seconds -> "HH:MM:SS" (the original showed a fixed "00:" hour column; this one counts hours too). */
  function clock(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
  }
  /** Seconds -> "M:SS" for compact labels. */
  const short = (seconds) => { const s = Math.max(0, Math.floor(seconds || 0)); return Math.floor(s / 60) + ':' + pad(s % 60); };
  const money = (n) => (n < 0 ? '-$' : '$') + formatNumber(Math.floor(Math.abs(n)));
  const int = (n) => formatNumber(Math.round(n));
  const pct = (ratio, dp) => formatNumber(ratio * 100, dp || 0) + '%';
  const ms = (n) => formatNumber(Math.round(n)) + 'ms';

  return { clock, short, money, int, pct, ms };
});

/* ---- js/core/simulation/kit.js ---- */
/** Shared by the parts of simulation.js. */
JB.module('pg.devopsTycoon.parts.SimulationKit', () => {
  const NS = 'pg.devopsTycoon.';
  const HEALTH_BANDS = [75, 50, 25];

  return { NS, HEALTH_BANDS };
});

/* ---- js/core/simulation/state.js ---- */
/** State, phases and the log. */
JB.module('pg.devopsTycoon.parts.SimulationState', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const { clamp, rng } = JB.require('math');
  const { NS, HEALTH_BANDS } = JB.require('pg.devopsTycoon.parts.SimulationKit');

  class SimulationState extends Emitter {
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

    _setPhase(p) {
      const prev = this.phase;
      this.phase = p;
      this.emit('phase', { phase: p, prev });
    }
  }

  return SimulationState;
});

/* ---- js/core/simulation/journal.js ---- */
/** The log and orders that wait their turn. */
JB.module('pg.devopsTycoon.parts.SimulationJournal', (JB) => {
  const SimulationState = JB.require('pg.devopsTycoon.parts.SimulationState');

  const LEVEL = { ok: 'ok', info: 'info', warn: 'warn', err: 'err', hq: 'hq', sys: 'sys' };

  class SimulationJournal extends SimulationState {
    /* ------------------------------------------------------------ operator API */

    node(id) { return this.nodes.find((n) => n.id === id) || null; }

    /** Add queued work to a node (batch jobs). Anything beyond the queue limit is dropped immediately. */
    _enqueue(n, amount) {
      const limit = this.effective(n) * this.rules.queueSeconds;
      const room = Math.max(0, limit - n.backlog);
      const take = Math.min(room, amount);
      n.backlog += take;
      this.stats.droppedTotal += amount - take;
      if (take > 0) n.utilization = 1;
    }

    log(level, text) {
      const entry = { level: LEVEL[level] || 'info', text, t: this.elapsed };
      this.emit('log', entry);
      return entry;
    }
  }

  return SimulationJournal;
});

/* ---- js/core/simulation/control.js ---- */
/** Start, pause and choosing a region. */
JB.module('pg.devopsTycoon.parts.SimulationControl', (JB) => {
  const SimulationJournal = JB.require('pg.devopsTycoon.parts.SimulationJournal');

  class SimulationControl extends SimulationJournal {
    start() {
      if (this.phase !== 'briefing') return false;
      this._setPhase('running');
      this.log('sys', '[SYSTEM] Command center online. Scenario: ' + this.scenario.name + (this.goal ? ' (survive ' + this.goal + 's).' : ' (endless).'));
      return true;
    }
    pause() { if (this.phase !== 'running') return false; this._setPhase('paused'); return true; }
    resume() { if (this.phase !== 'paused') return false; this._setPhase('running'); return true; }
    togglePause() { return this.phase === 'running' ? this.pause() : this.resume(); }

    _addSpike(def, source) {
      const s = { start: this.elapsed, duration: def.duration, amount: def.amount, region: def.region || null, label: def.label || 'Traffic spike', source };
      this.spikes.push(s);
      const where = s.region ? this.node(s.region).region.name : 'all regions';
      this.log('warn', '[TRAFFIC] ' + s.label + ': +' + s.amount.toLocaleString('en-US') + ' req/s on ' + where + ' for ' + s.duration + 's.');
      this.emit('spike', { spike: s, on: true });
      return s;
    }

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

    /** Manual spike helper (the chaos command uses this; tests use it directly). */
    injectSpike(def) { return this._addSpike(Object.assign({ duration: 8, amount: 2500, label: 'Chaos drill' }, def), 'manual'); }
  }

  return SimulationControl;
});

/* ---- js/core/simulation/commands.js ---- */
/** The operator’s commands. */
JB.module('pg.devopsTycoon.parts.SimulationCommands', (JB) => {
  const { clamp } = JB.require('math');
  const SimulationControl = JB.require('pg.devopsTycoon.parts.SimulationControl');

  class SimulationCommands extends SimulationControl {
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
  }

  return SimulationCommands;
});

/* ---- js/core/simulation/load.js ---- */
/** Sharing traffic between regions. */
JB.module('pg.devopsTycoon.parts.SimulationLoad', (JB) => {
  const { clamp } = JB.require('math');
  const SimulationCommands = JB.require('pg.devopsTycoon.parts.SimulationCommands');

  class SimulationLoad extends SimulationCommands {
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
  }

  return SimulationLoad;
});

/* ---- js/core/simulation/events.js ---- */
/** Samples, timers, hints and incidents. */
JB.module('pg.devopsTycoon.parts.SimulationEvents', (JB) => {
  const { clamp } = JB.require('math');
  const { NS, HEALTH_BANDS } = JB.require('pg.devopsTycoon.parts.SimulationKit');
  const SimulationLoad = JB.require('pg.devopsTycoon.parts.SimulationLoad');

  class SimulationEvents extends SimulationLoad {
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
  }

  return SimulationEvents;
});

/* ---- js/core/simulation/step.js ---- */
/** One step of simulated time. */
JB.module('pg.devopsTycoon.parts.SimulationStep', (JB) => {
  const { clamp } = JB.require('math');
  const SimulationEvents = JB.require('pg.devopsTycoon.parts.SimulationEvents');

  class SimulationStep extends SimulationEvents {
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
        const e = this.constructor.envelope(t - s.start, s.duration);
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
  }

  return SimulationStep;
});

/* ---- js/core/simulation.js ---- */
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
JB.module('pg.devopsTycoon.Simulation', (JB) => {
  const { HEALTH_BANDS } = JB.require('pg.devopsTycoon.parts.SimulationKit');
  const SimulationStep = JB.require('pg.devopsTycoon.parts.SimulationStep');

  class Simulation extends SimulationStep {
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
  }

  Simulation.HEALTH_BANDS = HEALTH_BANDS;
  return Simulation;
});

/* ---- js/core/advisor.js ---- */
/**
 * Advisor: a pure, rule-based "SRE advisor" that reads a Simulation and returns
 * the single most useful next move, or null when everything is nominal.
 * (The original page shipped an "SRE Advisor Recommendation" panel that was never
 * wired up; this is that feature, implemented and unit-tested.)
 *
 *   advise(sim) -> { id, tone: 'info' | 'warn' | 'err', text, command? } | null
 */
JB.module('pg.devopsTycoon.advise', () => {
  const fmt = (v) => Math.round(v).toLocaleString('en-US');
  const keyOf = (sim, id) => sim.commands.byId[id].key.toUpperCase();

  function ready(sim, id) { return !sim.check(id) || (sim.check(id).reason === 'target'); }

  function advise(sim) {
    if (!sim || sim.phase !== 'running') return null;
    const active = sim.nodes.filter((n) => !n.region.vault);
    const C = sim.commands.byId;

    // 1. Health is burning: stop the bleeding first.
    if (sim.dropped > sim.rules.dropThreshold && sim.health < 45 && ready(sim, 'routeDharmapuri')) {
      return { id: 'vault', tone: 'err', command: 'routeDharmapuri', text: 'Health at ' + Math.round(sim.health) + '% and ' + fmt(sim.dropped) + ' req/s dropping. Route overflow to the Dharmapuri DR Vault (' + keyOf(sim, 'routeDharmapuri') + ').' };
    }

    // 2. A node is dropping: fix the worst one.
    const worst = active.filter((n) => n.overflow > 1).sort((a, b) => b.overflow - a.overflow)[0];
    if (worst) {
      const name = worst.region.short;
      if (worst.degradation > 0.15 && ready(sim, 'flush')) {
        return { id: 'flush-' + worst.id, tone: 'warn', command: 'flush', node: worst.id, text: name + ' has lost ' + Math.round(worst.degradation * 100) + '% throughput to sustained overload. Target it and Flush Buffers (' + keyOf(sim, 'flush') + ') to recycle workers.' };
      }
      if (sim.budget >= C.autoScale.cost) {
        return { id: 'scale-' + worst.id, tone: 'warn', command: 'autoScale', node: worst.id, text: name + ' is dropping ' + fmt(worst.overflow) + ' req/s. Target it and Auto-Scale (' + keyOf(sim, 'autoScale') + ') for +30% capacity.' };
      }
      if (worst.cachedFor <= 0 && sim.budget >= C.caching.cost) {
        return { id: 'cache-' + worst.id, tone: 'warn', command: 'caching', node: worst.id, text: name + ' is dropping ' + fmt(worst.overflow) + ' req/s. Edge Caching (' + keyOf(sim, 'caching') + ') absorbs 40% of its ingress for 25s.' };
      }
    }

    // 3. Uneven load: a weighted balancer helps when one region is hot and another idle.
    const demands = active.map((n) => n.demand);
    const hi = Math.max.apply(null, demands);
    const lo = Math.min.apply(null, demands);
    if (hi > 0.95 && hi - lo > 0.45 && sim.effects.aiBalancer <= 0 && sim.budget >= C.aiBalancer.cost) {
      const hot = active[demands.indexOf(hi)].region.short;
      const cool = active[demands.indexOf(lo)].region.short;
      return { id: 'balance', tone: 'info', command: 'aiBalancer', text: 'Load is uneven: ' + hot + ' at ' + Math.round(hi * 100) + '% vs ' + cool + ' at ' + Math.round(lo * 100) + '%. The Predictive Load Balancer (' + keyOf(sim, 'aiBalancer') + ') routes by headroom.' };
    }

    // 4. Queueing delay: Little's law in action.
    const slow = active.filter((n) => n.latency - n.region.rtt > 200).sort((a, b) => b.latency - a.latency)[0];
    if (slow) {
      return { id: 'queue-' + slow.id, tone: 'info', node: slow.id, text: slow.region.short + ' queue adds ' + fmt(slow.latency - slow.region.rtt) + ' ms of wait (queue length / service rate). More capacity or less ingress shortens it.' };
    }

    // 5. Broke and calm: earn.
    if (sim.budget < C.caching.cost && !sim.cooldowns.processJobs) {
      const roomy = active.slice().sort((a, b) => a.demand - b.demand)[0];
      return { id: 'earn', tone: 'info', command: 'processJobs', node: roomy.id, text: 'Credits are low. ' + roomy.region.short + ' has the most headroom: target it and Process Enterprise Batch (' + keyOf(sim, 'processJobs') + ').' };
    }

    // 6. Traffic is climbing toward capacity: provision ahead of the crest.
    if (sim.load > 0.85 && sim.budget >= C.autoScale.cost) {
      return { id: 'provision', tone: 'info', command: 'autoScale', text: 'Increasing traffic detected: global load at ' + Math.round(sim.load * 100) + '%. Consider provisioning capacity now.' };
    }
    return null;
  }

  return advise;
});

/* ---- js/core/leaderboard.js ---- */
/**
 * Leaderboard: the local "SRE archives" (top runs by uptime). Pure: persistence
 * is injected (anything with get/set/remove, e.g. JB.core.Store), dates are passed in.
 *
 *   const board = new Leaderboard(new JB.core.Store('jb.devops-tycoon'), { legacy: new JB.core.Store('') });
 *   board.add({ uptime: 87, scenario: 'surge', won: false, date: '12/12/2026' });  // -> rank (0-based) or -1
 *
 * `legacy` migrates the original page's raw `devops-tycoon-scores` key once.
 */
JB.module('pg.devopsTycoon.Leaderboard', () => {
  const LEGACY_KEY = 'devops-tycoon-scores';
  const valid = (e) => e && typeof e === 'object' && Number.isFinite(e.uptime) && e.uptime >= 0;
  const norm = (e) => ({ uptime: Math.floor(e.uptime), scenario: e.scenario || 'surge', won: !!e.won, date: String(e.date || '') });

  class Leaderboard {
    constructor(store, opts) {
      const o = opts || {};
      this.store = store;
      this.limit = o.limit || 5;
      this.key = o.key || 'scores';
      if (o.legacy) this.migrate(o.legacy, o.legacyKey || LEGACY_KEY);
    }

    all() {
      const v = this.store.get(this.key, []);
      return Array.isArray(v) ? v.filter(valid).map(norm) : [];
    }

    best() { const a = this.all(); return a.length ? a[0] : null; }

    static compare(a, b) { return b.uptime - a.uptime || Number(b.won) - Number(a.won); }

    _save(list) {
      const top = list.filter(valid).map(norm).sort(Leaderboard.compare).slice(0, this.limit);
      this.store.set(this.key, top);
      return top;
    }

    /** Insert a run; returns its 0-based rank in the kept list, or -1 if it did not place. Ties keep the older run first. */
    add(entry) {
      if (!valid(entry)) throw new TypeError('Leaderboard.add: uptime must be a non-negative number');
      const e = norm(entry);
      const list = this.all().concat([e]).sort(Leaderboard.compare);
      const rank = list.indexOf(e);
      this.store.set(this.key, list.slice(0, this.limit));
      return rank < this.limit ? rank : -1;
    }

    migrate(legacy, key) {
      const old = legacy.get(key, null);
      if (!Array.isArray(old) || !old.length) return 0;
      const goal = 120;
      this._save(this.all().concat(old.filter(valid).map((s) => ({ uptime: s.uptime, date: s.date, scenario: 'surge', won: s.uptime >= goal }))));
      legacy.remove(key);
      return old.length;
    }

    clear() { this.store.remove(this.key); }
  }
  Leaderboard.LEGACY_KEY = LEGACY_KEY;
  return Leaderboard;
});

/* ---- js/ui/hud/readout.js ---- */
/** A number that glides to its next value. */
JB.module('pg.devopsTycoon.parts.HudReadout', (JB) => {
  const Component = JB.require('core.Component');
  const { damp } = JB.require('math');

  /** A number that eases toward a target and only touches the DOM when its text changes. */
  class Readout {
    constructor(el, format, lambda) { this.el = el; this.format = format; this.lambda = lambda || 10; this.value = null; this.target = 0; this.text = ''; }
    set(v) { this.target = v; if (this.value == null) this.value = v; }
    step(dt, snap) {
      if (this.value == null) return;
      this.value = snap ? this.target : damp(this.value, this.target, this.lambda, dt);
      if (Math.abs(this.value - this.target) < 1e-3) this.value = this.target;
      const t = this.format(this.value);
      if (t !== this.text) { this.text = t; this.el.textContent = t; }
    }
  }

  class HudReadout extends Component {
    static Readout = Readout;
  }

  return { HudReadout, Readout };
});

/* ---- js/ui/hud.js ---- */
/**
 * Hud: the headline readouts (uptime, credits, health) and the metric strip
 * (latency, req/s, packet loss, global load). Numbers tween toward the engine's
 * values every frame; credit changes from commands float a "+$150" delta.
 */
JB.module('pg.devopsTycoon.Hud', (JB) => {
  const { qs, h, replay, prefersReducedMotion } = JB.require('dom');
  const { clamp } = JB.require('math');
  const { Readout } = JB.require('pg.devopsTycoon.parts.HudReadout');
  const HudReadout = JB.require('pg.devopsTycoon.parts.HudReadout').HudReadout;

  class Hud extends HudReadout {
    static defaults = { sim: null };

    init() {
      const F = JB.require('pg.devopsTycoon.format');
      const root = this.el;
      this.F = F;
      this.$ = {
        uptime: qs('#uptime-display', root), goalBar: qs('#goal-bar', root), goalLabel: qs('#goal-label', root),
        budget: qs('#budget-display', root), creditsTile: qs('#credits-tile', root),
        health: qs('#health-percent', root), healthBar: qs('#health-bar', root), healthMeter: qs('#health-meter', root), healthTile: qs('#health-tile', root),
        latency: qs('#avg-latency', root), rps: qs('#req-per-sec', root), loss: qs('#packet-loss', root), load: qs('#global-load', root),
      };
      this.r = {
        budget: new Readout(this.$.budget, (v) => F.money(Math.round(v)), 9),
        health: new Readout(this.$.health, (v) => Math.round(v) + '%', 8),
        latency: new Readout(this.$.latency, (v) => F.ms(v), 6),
        rps: new Readout(this.$.rps, (v) => F.int(v), 8),
        loss: new Readout(this.$.loss, (v) => (v * 100).toFixed(1) + '%', 8),
        load: new Readout(this.$.load, (v) => Math.round(v * 100) + '%', 8),
      };
      this._band = '';
      const sim = this.opts.sim;
      this.subscribe(sim, 'command', (c) => { const d = c.reward - c.cost; if (d) this.delta(d); });
      this.subscribe(sim, 'reset', () => this.sync(true));
      this.sync(true);
    }

    /** Float a +/- credits delta above the credits tile and pop the value. */
    delta(amount) {
      const tile = this.$.creditsTile;
      const el = h('span', { class: 'dt-delta ' + (amount > 0 ? 'up' : 'down'), 'aria-hidden': 'true' }, (amount > 0 ? '+' : '-') + this.F.money(Math.abs(amount)));
      tile.appendChild(el);
      this.later(() => el.remove(), 1100);
      replay(this.$.budget, 'dt-pop');
    }

    _prop(el, prop, v) { const k = '_v' + prop; if (el[k] !== v) { el[k] = v; el.style.setProperty(prop, v); } }

    /** Read the engine and step tweens (call once per frame). */
    sync(snap, dt) {
      const sim = this.opts.sim;
      const $ = this.$;
      const still = snap || prefersReducedMotion();
      this.r.budget.set(sim.budget);
      this.r.health.set(sim.health);
      this.r.latency.set(sim.latency);
      this.r.rps.set(sim.traffic);
      this.r.loss.set(sim.loss);
      this.r.load.set(sim.load);
      Object.keys(this.r).forEach((k) => this.r[k].step(dt || 0, still));

      const up = this.F.clock(sim.elapsed);
      if ($.uptime.textContent !== up) $.uptime.textContent = up;
      const goal = sim.goal;
      this._prop($.goalBar, '--v', (goal ? clamp(sim.elapsed / goal, 0, 1) * 100 : 100).toFixed(1) + '%');
      const gl = goal ? 'Goal ' + this.F.short(goal) + ' · ' + this.F.short(Math.max(0, goal - sim.elapsed)) + ' left' : 'Endless sandbox';
      if ($.goalLabel.textContent !== gl) $.goalLabel.textContent = gl;

      const hv = this.r.health.value;
      this._prop($.healthBar, '--v', hv.toFixed(1) + '%');
      const now = String(Math.round(sim.health));
      if ($.healthMeter.getAttribute('aria-valuenow') !== now) $.healthMeter.setAttribute('aria-valuenow', now);
      const band = sim.health > 60 ? 'ok' : sim.health > 30 ? 'warn' : 'crit';
      if (band !== this._band) {
        if (this._band && band !== 'ok') replay($.health, 'dt-pop');
        this._band = band;
        $.healthTile.dataset.band = band;
      }
      const burning = sim.running && sim.dropped > sim.rules.dropThreshold;
      if ($.healthTile.classList.contains('is-burning') !== burning) $.healthTile.classList.toggle('is-burning', burning);
      const broke = sim.budget < 100;
      if ($.creditsTile.classList.contains('is-broke') !== broke) $.creditsTile.classList.toggle('is-broke', broke);
    }
  }
  return Hud;
});

/* ---- js/ui/node-grid/kit.js ---- */
/** Shared by the parts of node-grid.js. */
JB.module('pg.devopsTycoon.parts.NodeGridKit', () => {
  const fmt = (v) => Math.round(v).toLocaleString('en-US');

  return { fmt };
});

/* ---- js/ui/node-grid/card.js ---- */
/** Markup of one region card. */
JB.module('pg.devopsTycoon.parts.NodeGridCard', (JB) => {
  const { esc } = JB.require('dom');
  const { fmt } = JB.require('pg.devopsTycoon.parts.NodeGridKit');

  function cardHTML(n, i) {
    const r = n.region;
    return '<button type="button" class="dt-node" data-node="' + esc(n.id) + '" data-state="ok" aria-pressed="false" style="--d:' + i * 70 + 'ms">' +
      '<span class="dt-node-flag" aria-hidden="true">Targeted</span>' +
      '<span class="dt-node-top">' +
        '<span class="dt-node-name"><b>' + esc(r.name) + '</b><small>' + esc(n.id) + ' cluster · ' + esc(r.role) + '</small></span>' +
        '<span class="dt-dot" aria-hidden="true"></span>' +
      '</span>' +
      '<span class="dt-node-tags">' +
        '<kbd class="jb-kbd">' + (i + 1) + '</kbd>' +
        '<span class="jb-tag" data-f="cap">' + fmt(n.capacity) + ' rps</span>' +
        (r.multiplier !== 1 ? '<span class="jb-tag">' + r.multiplier + '× demand</span>' : '') +
        (r.vault ? '<span class="jb-tag">standby</span>' : '') +
        '<span class="jb-badge accent dt-b" data-b="cache" hidden><i class="fa-solid fa-bolt" aria-hidden="true"></i><span></span></span>' +
        '<span class="jb-badge dt-b dt-b-vault" data-b="vault" hidden><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><span>Absorbing</span></span>' +
        '<span class="jb-badge danger dt-b" data-b="degraded" hidden><i class="fa-solid fa-temperature-arrow-up" aria-hidden="true"></i><span></span></span>' +
      '</span>' +
      '<span class="dt-node-load"><span>CPU load</span><b class="jb-mono" data-f="util">0%</b></span>' +
      '<span class="jb-meter" aria-hidden="true"><i data-f="bar"></i></span>' +
      '<svg class="dt-spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path class="area" d=""/><polyline class="line" points=""/><line class="limit" x1="0" x2="100" y1="8" y2="8"/></svg>' +
      '<span class="dt-tel">' +
        '<span><span>Ingress</span><b class="jb-mono dt-c-accent" data-f="in">0</b></span>' +
        '<span><span>Local dropped</span><b class="jb-mono dt-c-danger" data-f="drop">0</b></span>' +
        '<span><span>Queue wait</span><b class="jb-mono" data-f="wait">0ms</b></span>' +
        '<span><span>Demand</span><b class="jb-mono" data-f="demand">0%</b></span>' +
      '</span>' +
    '</button>';
  }

  return { cardHTML };
});

/* ---- js/ui/node-grid/live.js ---- */
/** Values that change every frame. */
JB.module('pg.devopsTycoon.parts.NodeGridLive', (JB) => {
  const Component = JB.require('core.Component');
  const { prefersReducedMotion } = JB.require('dom');
  const { damp, clamp } = JB.require('math');
  const { fmt } = JB.require('pg.devopsTycoon.parts.NodeGridKit');

  class NodeGridLive extends Component {
    /** Write a custom property only when its value changed (avoids per-frame style invalidation). */
    _style(c, el, prop, v) { const k = 's' + prop; if (c.text[k] !== v) { c.text[k] = v; el.style.setProperty(prop, v); } }

    _badge(c, key, on, text) {
      const el = c.b[key];
      if (el.hidden === on) el.hidden = !on;
      if (on && el.lastChild.textContent !== text) el.lastChild.textContent = text;
    }

    _set(c, key, text) { if (c.text[key] !== text) { c.text[key] = text; c.f[key].textContent = text; } }

    frame(dt, snap) {
      const sim = this.opts.sim;
      const still = snap || prefersReducedMotion();
      const vaultOn = sim.effects.routeDharmapuri > 0;
      this.cards.forEach((c) => {
        const n = c.n;
        c.util = still ? n.utilization : damp(c.util, n.utilization, 9, dt);
        const pct = clamp(c.util, 0, 1) * 100;
        this._set(c, 'util', Math.round(pct) + '%');
        this._style(c, c.f.bar.parentNode, '--v', pct.toFixed(1) + '%');
        this._set(c, 'in', fmt(n.inflow));
        this._set(c, 'drop', fmt(n.overflow));
        this._set(c, 'wait', fmt(n.latency - n.region.rtt) + 'ms');
        this._set(c, 'demand', Math.round(n.demand * 100) + '%');
        this._set(c, 'cap', fmt(sim.effective(n)) + ' rps');

        const state = n.dropping ? 'down' : n.utilization > 0.9 ? 'hot' : n.utilization > 0.7 ? 'warm' : n.inflow > 0 ? 'ok' : 'idle';
        if (state !== c.state) { c.state = state; c.el.dataset.state = state; }
        // Pulse period: 2.4s idle-ish down to 0.5s when saturated.
        this._style(c, c.el, '--pulse', (2.4 - 1.9 * clamp(n.demand, 0, 1)).toFixed(1) + 's');

        const cache = n.cachedFor > 0;
        this._badge(c, 'cache', cache, cache ? 'Cached ' + Math.ceil(n.cachedFor) + 's' : '');
        this._badge(c, 'vault', n.region.vault && vaultOn, 'Absorbing');
        const deg = n.degradation > 0.04;
        this._badge(c, 'degraded', deg, deg ? '-' + Math.round(n.degradation * 100) + '% throughput' : '');
      });
    }

    /** Redraw sparklines (on each engine sample, 4 Hz). The dashed line marks 100% of capacity. */
    spark() {
      const max = 1.5;
      const size = this.opts.sim.rules.sparkSize;
      this.cards.forEach((c) => {
        const s = c.n.spark;
        if (!s.length) { c.line.setAttribute('points', ''); c.area.setAttribute('d', ''); return; }
        const x0 = 100 - ((s.length - 1) / Math.max(1, size - 1)) * 100;
        const pts = s.map((v, i) => (x0 + (i / Math.max(1, size - 1)) * 100).toFixed(1) + ',' + (24 - (clamp(v, 0, max) / max) * 22 - 1).toFixed(1));
        c.line.setAttribute('points', pts.join(' '));
        c.area.setAttribute('d', 'M' + pts[0].split(',')[0] + ',24 L' + pts.join(' L') + ' L100,24 Z');
      });
    }
  }

  return NodeGridLive;
});

/* ---- js/ui/node-grid.js ---- */
/**
 * NodeGrid: one card per region. Click (or 1-4) to target a node. Each card shows
 * a tweened CPU meter, a live demand sparkline, state colour (ok / warm / hot / down),
 * a status dot that pulses faster under load, effect badges, and hover/focus
 * telemetry. Incidents shake and flash the card.
 */
JB.module('pg.devopsTycoon.NodeGrid', (JB) => {
  const { qs, replay } = JB.require('dom');
  const { cardHTML } = JB.require('pg.devopsTycoon.parts.NodeGridCard');
  const NodeGridLive = JB.require('pg.devopsTycoon.parts.NodeGridLive');

  class NodeGrid extends NodeGridLive {
    static defaults = { sim: null };

    init() {
      const sim = this.opts.sim;
      this.listen(this.el, 'click', '[data-node]', (e, btn) => this.emit('select', btn.dataset.node));
      this.subscribe(sim, 'target', () => this.syncTarget());
      this.subscribe(sim, 'reset', () => this.render());
      this.subscribe(sim, 'sample', () => this.spark());
      this.subscribe(sim, 'incident', (p) => { if (p.on) this.alarm(p.node); });
      this.subscribe(sim, 'command', (c) => { if (c.node) this.flash(c.node, c.id); });
      this.render();
    }

    render() {
      const sim = this.opts.sim;
      this.el.innerHTML = sim.nodes.map(cardHTML).join('');
      this.cards = sim.nodes.map((n) => {
        const el = qs('[data-node="' + n.id + '"]', this.el);
        const f = {};
        el.querySelectorAll('[data-f]').forEach((x) => { f[x.dataset.f] = x; });
        const b = {};
        el.querySelectorAll('[data-b]').forEach((x) => { b[x.dataset.b] = x; });
        return { n, el, f, b, util: 0, state: 'ok', text: {}, line: qs('.line', el), area: qs('.area', el) };
      });
      this.syncTarget();
      this.spark();
      this.frame(0, true);
    }

    card(id) { return this.cards.find((c) => c.n.id === id); }

    syncTarget() {
      const t = this.opts.sim.target;
      this.cards.forEach((c) => c.el.setAttribute('aria-pressed', String(c.n.id === t)));
    }

    /** Shake + flash a card when it starts dropping traffic. */
    alarm(id) {
      const c = this.card(id);
      if (!c) return;
      replay(c.el, 'dt-shake');
    }

    /** Brief confirmation glow when a command lands on a node. */
    flash(id, cmd) {
      const c = this.card(id);
      if (!c) return;
      c.el.dataset.flash = cmd;
      replay(c.el, 'dt-flash');
    }
  }
  return NodeGrid;
});

/* ---- js/ui/traffic-chart/draw.js ---- */
/** Painting the chart. */
JB.module('pg.devopsTycoon.parts.TrafficChartDraw', (JB) => {
  const Component = JB.require('core.Component');

  /** Round a maximum up to a "nice" axis value (1, 2, 2.5, 5 x 10^n). */
  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, v))));
    const m = v / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }
  const kfmt = (v) => (v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(Math.round(v)));

  class TrafficChartDraw extends Component {
    static niceMax = niceMax;

    draw(progress) {
      const { ctx, colors: c, dpr } = this;
      const sim = this.opts.sim;
      const W = this.w, Hh = this.h;
      if (!W || !Hh) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, Hh);
      const pad = { l: 48, r: 12, t: 10, b: 22 };
      const pw = W - pad.l - pad.r, ph = Hh - pad.t - pad.b;
      if (pw <= 0 || ph <= 0) return;
      const max = this.max || this.opts.minMax;
      const y = (v) => pad.t + ph - (Math.min(v, max) / max) * ph;

      // Grid + y labels
      ctx.font = '600 10px ' + c.mono;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const gy = Math.round(pad.t + (ph / 4) * i) + 0.5;
        ctx.strokeStyle = c.grid;
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(W - pad.r, gy); ctx.stroke();
        ctx.fillStyle = c.text;
        ctx.fillText(kfmt(max - (max / 4) * i), pad.l - 8, gy);
      }
      // x labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const span = sim.rules.historySize * sim.rules.sampleEvery;
      [[0, '-' + span + 's'], [0.5, '-' + span / 2 + 's'], [1, 'now']].forEach(([f, label]) => {
        ctx.textAlign = f === 0 ? 'left' : f === 1 ? 'right' : 'center';
        ctx.fillText(label, pad.l + pw * f, Hh - 6);
      });

      const n = sim.rules.historySize;
      const dx = pw / (n - 1);
      const shift = (1 - (progress == null ? 1 : progress)) * dx;
      const xs = (len, i) => pad.l + pw - (len - 1 - i) * dx + shift;

      ctx.save();
      ctx.beginPath(); ctx.rect(pad.l, 0, pw, Hh); ctx.clip();
      const series = (data, color, opts) => {
        if (data.length < 2) return;
        const len = data.length;
        ctx.beginPath();
        data.forEach((v, i) => { const px = xs(len, i), py = y(v); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
        if (opts.fill) {
          ctx.save();
          ctx.lineTo(xs(len, len - 1), pad.t + ph); ctx.lineTo(xs(len, 0), pad.t + ph); ctx.closePath();
          ctx.globalAlpha = opts.fill; ctx.fillStyle = color; ctx.fill();
          ctx.restore();
          ctx.beginPath();
          data.forEach((v, i) => { const px = xs(len, i), py = y(v); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
        }
        ctx.setLineDash(opts.dash || []);
        ctx.lineWidth = opts.width || 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = color; ctx.stroke();
        ctx.setLineDash([]);
        if (opts.head) {
          const px = xs(len, len - 1), py = y(data[len - 1]);
          ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
        }
      };
      const H = sim.history;
      series(H.capacity, c.capacity, { dash: [5, 5], width: 1.5 });
      series(H.traffic, c.traffic, { fill: 0.1, head: true });
      series(H.dropped, c.dropped, { fill: 0.16, head: H.dropped.length && H.dropped[H.dropped.length - 1] > 1 });
      ctx.restore();

      if (H.traffic.length < 2) {
        ctx.fillStyle = c.text;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '600 12px ' + c.mono;
        ctx.fillText(sim.phase === 'briefing' ? 'Awaiting traffic: start the simulation' : 'Collecting samples…', pad.l + pw / 2, pad.t + ph / 2);
      }
    }
  }

  return { TrafficChartDraw, niceMax };
});

/* ---- js/ui/traffic-chart.js ---- */
/**
 * TrafficChart: canvas line chart of inbound, dropped and capacity req/s over the
 * last 30 s. DPR-aware, resizes with its container, scrolls smoothly between
 * engine samples, and re-reads its colours from the design tokens on theme change.
 */
JB.module('pg.devopsTycoon.TrafficChart', (JB) => {
  const { prefersReducedMotion } = JB.require('dom');
  const { niceMax } = JB.require('pg.devopsTycoon.parts.TrafficChartDraw');
  const TrafficChartDraw = JB.require('pg.devopsTycoon.parts.TrafficChartDraw').TrafficChartDraw;

  class TrafficChart extends TrafficChartDraw {
    static defaults = { sim: null, minMax: 6000 };

    init() {
      this.canvas = this.el;
      this.ctx = this.canvas.getContext('2d');
      this.max = this.opts.minMax;
      this.dirty = true;
      this.readColors();
      this.addCleanup(JB.theme.onChange(() => { this.readColors(); this.dirty = true; }));
      const ro = this.observe(new ResizeObserver(() => this.resize()));
      ro.observe(this.canvas.parentElement);
      this.subscribe(this.opts.sim, 'sample', () => { this.dirty = true; });
      this.subscribe(this.opts.sim, 'reset', () => { this.max = this.opts.minMax; this.dirty = true; });
      this.resize();
    }

    readColors() {
      const cs = getComputedStyle(document.documentElement);
      const v = (n) => cs.getPropertyValue(n).trim();
      this.colors = { traffic: v('--jb-accent'), dropped: v('--jb-danger'), capacity: v('--jb-success'), grid: v('--jb-line'), text: v('--jb-subtle'), surface: v('--jb-surface'), mono: v('--jb-mono') || 'monospace' };
      this.canvas.dataset.theme = JB.theme.get();
    }

    resize() {
      const box = this.canvas.getBoundingClientRect();
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(box.width * dpr));
      const hgt = Math.max(1, Math.round(box.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== hgt) { this.canvas.width = w; this.canvas.height = hgt; }
      this.dpr = dpr; this.w = box.width; this.h = box.height;
      this.dirty = true;
      this.draw(this.opts.sim.sampleProgress);
    }

    /** Called every frame; redraws while running (smooth scroll) or when data/theme changed. */
    frame(dt) {
      const sim = this.opts.sim;
      const smooth = sim.running && !prefersReducedMotion();
      if (!smooth && !this.dirty) return;
      // Ease the y-axis maximum so rescaling never jumps.
      const H = sim.history;
      const peak = Math.max(this.opts.minMax, ...H.traffic, ...H.capacity) * 1.08;
      const target = niceMax(peak);
      this.max = prefersReducedMotion() ? target : this.max + (target - this.max) * Math.min(1, dt * 4 || 1);
      this.draw(smooth ? sim.sampleProgress : 1);
      this.dirty = false;
    }
  }
  return TrafficChart;
});

/* ---- js/ui/command-deck.js ---- */
/**
 * CommandDeck: renders every command from data/commands.js, grouped, and keeps
 * each button's live state in sync every frame: cooldown progress, active-effect
 * countdown, "needs target" and "can't afford". Emits 'run' with the command id;
 * rejected commands shake.
 */
JB.module('pg.devopsTycoon.CommandDeck', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, qs, replay } = JB.require('dom');

  class CommandDeck extends Component {
    static defaults = { sim: null };

    init() {
      const sim = this.opts.sim;
      const C = sim.commands;
      this.el.innerHTML = C.groups.map((g) => {
        const items = C.list.filter((c) => c.group === g.id);
        return '<div class="dt-cmd-group" role="group" aria-labelledby="grp-' + g.id + '"><span class="jb-label" id="grp-' + g.id + '"><i class="fa-solid ' + esc(g.icon) + '" aria-hidden="true"></i> ' + esc(g.label) + '</span>' +
          items.map((c) => {
            const price = c.reward ? '+$' + c.reward : c.cost ? '$' + c.cost : 'Free';
            return '<button type="button" class="jb-btn dt-cmd" data-cmd="' + c.id + '" data-tone="' + c.tone + '" aria-describedby="cmd-' + c.id + '-desc" aria-keyshortcuts="' + c.key + '">' +
              '<span class="dt-cmd-ic" aria-hidden="true"><i class="fa-solid ' + esc(c.icon) + '"></i></span>' +
              '<span class="dt-cmd-txt"><b>' + esc(c.label) + '</b><small id="cmd-' + c.id + '-desc">' + esc(c.desc) + '</small></span>' +
              '<span class="dt-cmd-end"><span class="jb-mono dt-cmd-cost' + (c.reward ? ' earn' : '') + '">' + price + '</span><span class="dt-cmd-state jb-mono" data-state></span><kbd class="jb-kbd">' + c.key.toUpperCase() + '</kbd></span>' +
              '<span class="dt-cmd-bar" aria-hidden="true"></span>' +
            '</button>';
          }).join('') + '</div>';
      }).join('');
      this.buttons = C.list.map((c) => {
        const el = qs('[data-cmd="' + c.id + '"]', this.el);
        return { c, el, state: qs('[data-state]', el), cls: '', text: '' };
      });
      this.listen(this.el, 'click', '[data-cmd]', (e, btn) => this.emit('run', btn.dataset.cmd));
      this.subscribe(sim, 'denied', (d) => this.reject(d.id));
      this.subscribe(sim, 'command', (r) => { const b = this.btn(r.id); if (b) replay(b.el, 'dt-fired'); });
      JB.motion.refresh(this.el);
      this.frame();
    }

    btn(id) { return this.buttons.find((b) => b.c.id === id); }

    reject(id) { const b = this.btn(id); if (b) replay(b.el, 'dt-shake'); }

    frame() {
      const sim = this.opts.sim;
      const live = sim.running;
      this.buttons.forEach((b) => {
        const c = b.c;
        const cd = sim.cooldowns[c.id] || 0;
        const act = c.duration && c.id !== 'spike' ? sim.activeFor(c.id) : 0;
        let mode = '', p = 0, text = '';
        if (act > 0) { mode = 'is-active'; p = act / c.duration; text = Math.ceil(act) + 's'; }
        else if (cd > 0) { mode = 'is-cooling'; p = cd / c.cooldown; text = Math.ceil(cd) + 's'; }
        const broke = c.cost > 0 && sim.budget < c.cost;
        const needs = c.needsTarget && !sim.target;
        const key = mode + broke + needs + live;
        if (key !== b.cls) {
          b.cls = key;
          const L = b.el.classList;
          L.toggle('is-active', mode === 'is-active');
          L.toggle('is-cooling', mode === 'is-cooling');
          L.toggle('is-broke', broke);
          L.toggle('needs-target', needs);
          L.toggle('is-idle', !live);
        }
        const pv = p.toFixed(3);
        if (pv !== b.p) { b.p = pv; b.el.style.setProperty('--p', pv); }
        if (text !== b.text) { b.text = text; b.state.textContent = text; }
      });
    }
  }
  return CommandDeck;
});

/* ---- js/ui/ops-log.js ---- */
/**
 * OpsLog: the operations system log. Entries animate in (shared .jb-log rise),
 * carry a [HH:MM:SS] simulation timestamp, stay capped, and auto-scroll only
 * while the reader is already at the bottom.
 */
JB.module('pg.devopsTycoon.OpsLog', (JB) => {
  const Component = JB.require('core.Component');
  const { h } = JB.require('dom');

  const BOOT = [
    ['sys', '[SYSTEM] Initializing kernel...'],
    ['sys', '[SYSTEM] Booting regional matrices...'],
    ['sys', '[SYSTEM] Establishing subsea fiber links...'],
    ['ok', 'Welcome, SRE. System is online.'],
  ];
  const ICON = { ok: 'fa-circle-check', info: 'fa-circle-info', warn: 'fa-triangle-exclamation', err: 'fa-circle-xmark', hq: 'fa-headset', sys: 'fa-angle-right' };

  class OpsLog extends Component {
    static defaults = { sim: null, max: 120 };
    static BOOT = BOOT;

    init() {
      const sim = this.opts.sim;
      this.subscribe(sim, 'log', (e) => this.add(e));
      this.subscribe(sim, 'reset', () => this.boot());
      this.boot();
    }

    boot() {
      this.el.textContent = '';
      BOOT.forEach(([level, text]) => this.add({ level, text, t: 0 }));
    }

    clear() { this.el.textContent = ''; this.add({ level: 'sys', text: '[SYSTEM] Log cleared.', t: this.opts.sim.elapsed }); }

    add(e) {
      const F = JB.require('pg.devopsTycoon.format');
      const el = this.el;
      const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      const row = h('div', { class: 'dt-line ' + e.level },
        h('time', null, '[' + F.clock(e.t) + ']'),
        h('i', { class: 'fa-solid ' + (ICON[e.level] || ICON.info), 'aria-hidden': 'true' }),
        h('span', null, e.text));
      el.appendChild(row);
      while (el.children.length > this.opts.max) el.firstChild.remove();
      if (stick) el.scrollTop = el.scrollHeight;
      return row;
    }
  }
  return OpsLog;
});

/* ---- js/ui/comms-bar.js ---- */
/**
 * CommsBar: one inline channel above the chart (it never covers controls).
 *   1. HQ comms link: scripted scenario hints; stay until acknowledged (button or K).
 *   2. SRE advisor: live recommendation from core/advisor.js, refreshed twice a second.
 *   3. Nominal: nothing to do.
 * Swaps animate in; a new HQ message flashes the bar.
 */
JB.module('pg.devopsTycoon.CommsBar', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, replay } = JB.require('dom');

  const MODES = {
    hq: { label: 'HQ comms link', icon: 'fa-headset' },
    advisor: { label: 'SRE advisor recommendation', icon: 'fa-robot' },
    nominal: { label: 'SRE advisor', icon: 'fa-circle-check' },
    idle: { label: 'SRE advisor', icon: 'fa-satellite-dish' },
    paused: { label: 'Simulation paused', icon: 'fa-pause' },
    ended: { label: 'Run complete', icon: 'fa-flag-checkered' },
  };

  class CommsBar extends Component {
    static defaults = { sim: null, advise: null, every: 0.5 };

    init() {
      const sim = this.opts.sim;
      this.$ = { icon: qs('.dt-comms-icon i', this.el), label: qs('[data-comms-label]', this.el), text: qs('[data-comms-text]', this.el), ack: qs('[data-ack]', this.el) };
      this.hq = null;
      this.key = '';
      this._t = 0;
      this.listen(this.$.ack, 'click', () => this.acknowledge());
      this.subscribe(sim, 'hint', (hint) => { this.hq = hint; this.refresh(true); replay(this.el, 'dt-flash'); });
      this.subscribe(sim, 'reset', () => { this.hq = null; this.refresh(true); });
      this.subscribe(sim, 'phase', () => this.refresh(true));
      this.refresh(true);
    }

    get message() { return this.hq; }

    acknowledge() {
      if (!this.hq) return false;
      this.hq = null;
      this.refresh(true);
      return true;
    }

    frame(dt) {
      this._t += dt;
      if (this._t >= this.opts.every) { this._t = 0; this.refresh(false); }
    }

    refresh(force) {
      const sim = this.opts.sim;
      let mode, text, tone = '';
      if (this.hq) { mode = 'hq'; text = this.hq.text; }
      else if (sim.phase === 'briefing') { mode = 'idle'; text = 'Standing by. Start the simulation to receive guidance.'; }
      else if (sim.phase === 'paused') { mode = 'paused'; text = 'Time is frozen. Resume (Space) when you are ready.'; }
      else if (sim.ended) { mode = 'ended'; text = sim.result && sim.result.won ? 'Stability achieved. Reboot the matrix to try another scenario.' : 'Post-incident review: watch which region failed first and what it needed.'; }
      else {
        const a = this.opts.advise(sim);
        if (a) { mode = 'advisor'; text = a.text; tone = a.tone; this.advice = a; }
        else { mode = 'nominal'; text = 'All regions within capacity. Bank credits and pre-provision before the next crest.'; this.advice = null; }
      }
      const key = mode + '|' + (this.hq ? this.hq.id : this.advice && mode === 'advisor' ? this.advice.id : '');
      if (!force && key === this.key && this.$.text.textContent === text) return;
      const changed = key !== this.key;
      this.key = key;
      const m = MODES[mode];
      this.el.dataset.mode = mode;
      this.el.dataset.tone = tone;
      this.$.icon.className = 'fa-solid ' + m.icon;
      this.$.label.textContent = m.label;
      this.$.text.textContent = text;
      this.$.ack.hidden = mode !== 'hq';
      if (changed) replay(this.$.text, 'dt-rise');
    }
  }
  return CommsBar;
});

/* ---- js/ui/layers/screens.js ---- */
/** The screens on top of the board. */
JB.module('pg.devopsTycoon.parts.LayersScreens', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, esc, prefersReducedMotion } = JB.require('dom');

  class LayersScreens extends Component {
    _show(el) {
      if (!el.hidden && el.classList.contains('open')) return;
      clearTimeout(el._t);
      el.hidden = false;
      requestAnimationFrame(() => { el.classList.add('open'); this.moveThumb(); });
    }

    _hide(el) {
      if (el.hidden) return;
      el.classList.remove('open');
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.hidden = true; }, prefersReducedMotion() ? 0 : 260);
    }

    get open() { return !this.$.briefing.hidden || !this.$.result.hidden; }

    showBriefing() { this._hide(this.$.result); this._show(this.$.briefing); this.later(() => qs('#btn-start', this.el).focus({ preventScroll: true }), 50); }

    showResult(result, rank) {
      const F = JB.require('pg.devopsTycoon.format');
      const $ = this.$;
      const card = $.result.firstElementChild;
      card.dataset.won = String(result.won);
      $.title.textContent = result.title;
      $.body.textContent = result.body;
      $.icon.innerHTML = '<i class="fa-solid ' + (result.won ? 'fa-circle-check' : 'fa-circle-xmark') + '"></i>';
      const s = result.stats;
      const served = s.servedTotal + s.droppedTotal;
      const rows = [
        ['Uptime', F.clock(result.uptime)],
        ['Lowest health', Math.round(s.minHealth) + '%'],
        ['Peak traffic', F.int(s.peakTraffic) + ' req/s'],
        ['Requests dropped', F.int(s.droppedTotal) + (served > 0 ? ' (' + (s.droppedTotal / served * 100).toFixed(2) + '%)' : '')],
        ['Credits earned', F.money(s.earned)],
        ['Commands run', String(s.commands)],
      ];
      $.stats.innerHTML = rows.map(([k, v], i) => '<div style="--d:' + (i * 60 + 120) + 'ms"><dt>' + esc(k) + '</dt><dd class="jb-mono">' + esc(v) + '</dd></div>').join('');
      $.rank.hidden = !(rank >= 0);
      if (rank >= 0) $.rank.innerHTML = '<i class="fa-solid fa-trophy" aria-hidden="true"></i> ' + (rank === 0 ? 'New personal best!' : 'Ranked #' + (rank + 1) + ' in your archives.');
      this._hide($.briefing);
      this._show($.result);
      this.later(() => qs('#btn-reboot', this.el).focus({ preventScroll: true }), 80);
    }

    hideAll() { this._hide(this.$.briefing); this._hide(this.$.result); }
  }

  return LayersScreens;
});

/* ---- js/ui/layers.js ---- */
/**
 * Layers: the two in-workspace overlays.
 *   briefing  SRE Command Briefing + scenario picker (segmented control) + start
 *   result    victory / outage card with run stats, rank, reboot and leaderboard actions
 * They cover only the workspace (never the shared header), so the page stays navigable.
 * Events: 'scenario' (id), 'start', 'reboot', 'scenarios', 'board'.
 */
JB.module('pg.devopsTycoon.Layers', (JB) => {
  const { qs, qsa, esc } = JB.require('dom');
  const LayersScreens = JB.require('pg.devopsTycoon.parts.LayersScreens');

  class Layers extends LayersScreens {
    static defaults = { sim: null };

    init() {
      const sim = this.opts.sim;
      const root = this.el;
      this.$ = {
        briefing: qs('#briefing', root), result: qs('#result', root), seg: qs('#scenario-seg', root), blurb: qs('#scenario-blurb', root),
        title: qs('#status-title', root), body: qs('#status-body', root), icon: qs('#status-icon', root), stats: qs('#status-stats', root), rank: qs('#status-rank', root),
      };
      this.$.seg.innerHTML = '<span class="jb-seg-thumb" aria-hidden="true"></span>' + sim.scenarios.map((s) =>
        '<button type="button" data-scenario="' + esc(s.id) + '" aria-pressed="false"><i class="fa-solid ' + esc(s.icon) + '" aria-hidden="true"></i>' + esc(s.name) + '</button>').join('');
      this.thumb = qs('.jb-seg-thumb', this.$.seg);
      this.listen(this.$.seg, 'click', '[data-scenario]', (e, b) => this.emit('scenario', b.dataset.scenario));
      this.listen(qs('#btn-start', root), 'click', () => this.emit('start'));
      this.listen(qs('#btn-reboot', root), 'click', () => this.emit('reboot'));
      this.listen(qs('#btn-scenarios', root), 'click', () => this.emit('scenarios'));
      this.listen(qs('#btn-result-board', root), 'click', () => this.emit('board'));
      this.listen(window, 'resize', () => this.moveThumb(), { passive: true });
      this.selectScenario(sim.scenario.id);
    }

    selectScenario(id) {
      const sim = this.opts.sim;
      const s = sim.scenarios.find((x) => x.id === id) || sim.scenario;
      qsa('[data-scenario]', this.$.seg).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scenario === s.id)));
      this.$.blurb.textContent = s.blurb;
      qs('#brief-goal', this.el).textContent = s.goal
        ? 'Survive ' + s.goal + ' seconds of peak traffic to achieve "System Stability".'
        : 'No clock: stay online as long as you can. Your uptime is archived when cluster health runs out.';
      this.moveThumb();
    }

    moveThumb() {
      const on = qs('[data-scenario][aria-pressed="true"]', this.$.seg);
      if (!on || !on.offsetWidth) return;
      this.thumb.style.width = on.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
    }
  }
  return Layers;
});

/* ---- js/ui/leaderboard-dialog.js ---- */
/**
 * LeaderboardDialog: the "SRE Leaderboard" archive (top 5 local runs).
 * Uses the shared .jb-dialog look; closes on Esc, backdrop click or either close button,
 * and returns focus to whatever opened it.
 */
JB.module('pg.devopsTycoon.LeaderboardDialog', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, esc, prefersReducedMotion } = JB.require('dom');

  class LeaderboardDialog extends Component {
    static defaults = { board: null, scenarios: [] };

    init() {
      this.list = qs('#leaderboard-list', this.el);
      this.listen(this.el, 'click', (e) => { if (e.target === this.el || e.target.closest('[data-close]')) this.close(); });
      this.listen(document, 'keydown', (e) => { if (e.key === 'Escape' && this.isOpen) { e.stopPropagation(); this.close(); } }, true);
    }

    get isOpen() { return !this.el.hidden; }

    toggle() { return this.isOpen ? this.close() : this.open(); }

    open(highlight) {
      const F = JB.require('pg.devopsTycoon.format');
      const names = {};
      this.opts.scenarios.forEach((s) => { names[s.id] = s.name; });
      const rows = this.opts.board.all();
      this.list.innerHTML = rows.length
        ? rows.map((s, i) => '<li class="' + (i === highlight ? 'is-new' : '') + '" style="--d:' + i * 60 + 'ms">' +
            '<span class="dt-rank-n">#' + (i + 1) + '</span>' +
            '<span class="dt-rank-main"><b class="jb-mono">' + esc(F.clock(s.uptime)) + '</b><small>' + esc(names[s.scenario] || s.scenario) + '</small></span>' +
            '<span class="jb-badge ' + (s.won ? 'live' : 'danger') + '">' + (s.won ? 'Stable' : 'Outage') + '</span>' +
            '<span class="dt-rank-date">' + esc(s.date) + '</span></li>').join('')
        : '<li class="jb-empty"><i class="fa-solid fa-box-archive" aria-hidden="true"></i>No archives found.</li>';
      this._last = document.activeElement;
      clearTimeout(this._t);
      this.el.hidden = false;
      requestAnimationFrame(() => { this.el.classList.add('open'); qs('[data-close]', this.el).focus(); });
      this.emit('open');
      return true;
    }

    close() {
      if (!this.isOpen) return false;
      this.el.classList.remove('open');
      clearTimeout(this._t);
      this._t = setTimeout(() => { this.el.hidden = true; }, prefersReducedMotion() ? 0 : 250);
      if (this._last && this._last.focus) this._last.focus({ preventScroll: true });
      this.emit('close');
      return false;
    }
  }
  return LeaderboardDialog;
});

/* ---- js/main/actions.js ---- */
/** What the operator can do. */
JB.module('pg.devopsTycoon.main.actions', (JB) => (app) => {
  const { qs, replay } = JB.dom;
  Object.assign(app, { start, restart, primary, chooseScenario, select, command });

  /* ---------- actions ---------- */
  function start() {
    if (app.sim.phase === 'briefing') { app.sim.start(); app.layers.hideAll(); JB.toast('Command center online', { type: 'success', icon: 'fa-satellite-dish' }); }
  }
  function restart(toBriefing) {
    app.sim.reset(app.sim.scenario.id, app.newSeed());
    if (toBriefing) { app.layers.showBriefing(); return; }
    app.sim.start();
    app.layers.hideAll();
    JB.toast('Matrix rebooted', { type: 'info', icon: 'fa-power-off' });
  }
  function primary() {
    if (app.sim.phase === 'briefing') start();
    else if (app.sim.ended) restart(false);
    else if (app.sim.togglePause()) JB.toast(app.sim.phase === 'paused' ? 'Paused' : 'Resumed', { icon: app.sim.phase === 'paused' ? 'fa-pause' : 'fa-play', duration: 1200 });
  }
  function chooseScenario(id) {
    if (app.sim.phase !== 'briefing' || id === app.sim.scenario.id) { app.layers.selectScenario(app.sim.scenario.id); return; }
    app.store.set('scenario', id);
    app.sim.reset(id, app.newSeed());
    app.layers.selectScenario(id);
  }
  function select(id) {
    app.sim.select(id);
  }
  function command(id) {
    const r = app.sim.run(id);
    if (r.ok) JB.toast(app.sim.commands.byId[id].label + (r.node ? ' · ' + app.sim.node(r.node).region.short : ''), { type: 'success', icon: app.sim.commands.byId[id].icon, duration: 1600 });
    else {
      JB.toast(r.message, { type: 'error' });
      if (r.reason === 'target') replay(qs('.dt-nodes-panel'), 'dt-need');
    }
    return r;
  }
});

/* ---- js/main/paint.js ---- */
/** Labels that follow the simulation. */
JB.module('pg.devopsTycoon.main.paint', (JB) => (app) => {
  const NS = JB.pg.devopsTycoon;
  const { replay } = JB.dom;
  const F = NS.format;
  Object.assign(app, { showBest, paintPhase, paintTarget });

  function showBest() {
    const b = app.board.best();
    app.best.textContent = b ? F.clock(b.uptime) : '--:--';
  }

  /* ---------- engine -> page ---------- */
  function paintPhase() {
    const p = app.sim.phase;
    app.main.dataset.phase = p;
    const label = { briefing: 'Start', running: 'Pause', paused: 'Resume', won: 'Play again', lost: 'Play again' }[p];
    const icon = { briefing: 'fa-play', running: 'fa-pause', paused: 'fa-play', won: 'fa-rotate-right', lost: 'fa-rotate-right' }[p];
    app.runBtn.querySelector('[data-label]').textContent = label;
    app.runBtn.querySelector('i').className = 'fa-solid ' + icon;
    app.runBtn.setAttribute('aria-label', label + ' simulation');
    app.restartBtn.disabled = p === 'briefing';
    app.chartState.hidden = p !== 'paused';
  }
  function paintTarget() {
    const n = app.sim.node(app.sim.target);
    app.targetLabel.innerHTML = n ? '<i class="fa-solid fa-crosshairs" aria-hidden="true"></i>' + JB.dom.esc(n.id.toUpperCase()) : 'Global mode';
    app.targetLabel.setAttribute('aria-label', n ? 'Target: ' + n.id.toUpperCase() : 'Global mode');
    app.targetLabel.classList.toggle('accent', !!n);
    app.modeHint.textContent = n ? 'Targeting ' + n.region.short : 'Target a node';
    app.modeHint.classList.toggle('is-set', !!n);
    replay(app.targetLabel, 'dt-pop');
  }
});

/* ---- js/main/views.js ---- */
/** The simulation and its views. */
JB.module('pg.devopsTycoon.main.views', (JB) => (app) => {
  const NS = JB.pg.devopsTycoon;
  const { qs } = JB.dom;

  const store = app.store = new JB.core.Store('jb.devops-tycoon');
  const newSeed = app.newSeed = () => ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);

  /* ---------- state ---------- */
  const saved = store.get('scenario', 'surge');
  const sim = app.sim = new NS.Simulation({ seed: newSeed(), scenario: NS.scenarios.byId(saved) ? saved : 'surge' });
  const board = app.board = new NS.Leaderboard(store, { legacy: new JB.core.Store('') });

  /* ---------- views ---------- */
  const main = app.main = qs('#main');
  app.hud = new NS.Hud(main, { sim }).mount();
  app.nodes = new NS.NodeGrid(qs('#nodes'), { sim }).mount();
  app.chart = new NS.TrafficChart(qs('#traffic-chart'), { sim }).mount();
  app.deck = new NS.CommandDeck(qs('#commands'), { sim }).mount();
  app.log = new NS.OpsLog(qs('#console-output'), { sim }).mount();
  app.comms = new NS.CommsBar(qs('#comms'), { sim, advise: NS.advise }).mount();
  app.layers = new NS.Layers(qs('#workspace'), { sim }).mount();
  app.dialog = new NS.LeaderboardDialog(qs('#leaderboard-modal'), { board, scenarios: sim.scenarios }).mount();

  app.runBtn = qs('#btn-run');
  app.restartBtn = qs('#btn-restart');
  app.targetLabel = qs('#target-label');
  app.modeHint = qs('#command-mode-hint');
  app.chartState = qs('#chart-state');
  app.best = qs('#best-uptime-display');
});

/* ---- js/main/events.js ---- */
/** Wiring simulation, views and buttons. */
JB.module('pg.devopsTycoon.main.events', (JB) => (app) => {
  const { qs, replay } = JB.dom;

  app.sim.on('phase', app.paintPhase);
  app.sim.on('reset', () => { app.paintPhase(); app.paintTarget(); });
  app.sim.on('target', app.paintTarget);
  app.sim.on('hint', () => JB.toast('New orders from HQ', { icon: 'fa-headset', duration: 1800 }));
  app.sim.on('end', (res) => {
    const rank = app.board.add({ uptime: res.uptime, scenario: res.scenario, won: res.won, date: new Date().toLocaleDateString() });
    app.showBest();
    replay(app.best, 'dt-pop');
    app.layers.showResult(res, rank);
    JB.toast(res.won ? 'System stable' : 'Critical failure', { type: res.won ? 'success' : 'error' });
    app.layers.lastRank = rank;
  });

  /* ---------- page -> engine ---------- */
  app.runBtn.addEventListener('click', app.primary);
  app.restartBtn.addEventListener('click', () => app.restart(false));
  qs('#btn-board').addEventListener('click', () => app.dialog.open());
  qs('#log-clear').addEventListener('click', () => app.log.clear());
  app.nodes.on('select', app.select);
  app.deck.on('run', app.command);
  app.layers.on('scenario', app.chooseScenario);
  app.layers.on('start', app.start);
  app.layers.on('reboot', () => app.restart(false));
  app.layers.on('scenarios', () => app.restart(true));
  app.layers.on('board', () => app.dialog.open(app.layers.lastRank));

  /* ---------- loop ---------- */
  JB.core.ticker.add((dt) => {
    app.sim.tick(dt);
    app.hud.sync(false, dt);
    app.nodes.frame(dt);
    app.chart.frame(dt);
    app.deck.frame();
    app.comms.frame(dt);
  });
  app.free = () => !app.dialog.isOpen;
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts and the first screen. */
JB.module('pg.devopsTycoon.main.shortcuts', (JB) => (app) => {
  const NS = JB.pg.devopsTycoon;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', label: 'Start / pause / resume', run: app.primary, when: app.free });
  sc.register({ key: 'r', label: 'Restart scenario', run: () => { if (app.sim.phase !== 'briefing') app.restart(false); }, when: app.free });
  sc.register({ key: ['1', '2', '3', '4'], label: 'Target node 1–4 (again to release)', run: (e) => { const n = app.sim.nodes[Number(e.key) - 1]; if (n) app.select(n.id); }, when: app.free });
  sc.register({ key: '0', label: 'Global mode (release target)', run: () => app.sim.select(null), when: app.free });
  sc.register({ key: 'escape', label: 'Release target', hidden: true, run: () => app.sim.select(null), when: () => app.free() && !!app.sim.target });
  app.sim.commands.list.forEach((c) => sc.register({ key: c.key, label: c.label, group: 'Commands', run: () => app.command(c.id), when: app.free }));
  sc.register({ key: 'k', label: 'Acknowledge HQ command', run: () => app.comms.acknowledge(), when: app.free });
  sc.register({ key: 'h', label: 'SRE leaderboard', run: () => app.dialog.toggle() });
  sc.register({ key: 'enter', label: 'Initialize command center', hidden: true, run: app.start, when: () => app.free() && app.sim.phase === 'briefing' && !(document.activeElement && document.activeElement.closest('button, a')) });

  /* ---------- boot ---------- */
  app.paintPhase();
  app.paintTarget();
  app.showBest();
  app.layers.showBriefing();

  NS.app = { sim: app.sim, board: app.board, store: app.store, hud: app.hud, nodes: app.nodes, chart: app.chart, deck: app.deck, log: app.log, comms: app.comms, layers: app.layers, dialog: app.dialog, start: app.start, restart: app.restart, command: app.command, select: app.select };
});

/* ---- js/main.js ---- */
/**
 * DevOps Load Simulator: composition root.
 * Wires the pure engine (core/simulation.js) to the views (ui/*), drives it from
 * the shared ticker, persists the scenario + leaderboard, and registers shortcuts.
 * Nothing here simulates or renders on its own; it only connects pieces.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.devopsTycoon;
  [main.actions, main.paint, main.views, main.events, main.shortcuts].forEach((install) => install(app));
});
