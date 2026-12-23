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
