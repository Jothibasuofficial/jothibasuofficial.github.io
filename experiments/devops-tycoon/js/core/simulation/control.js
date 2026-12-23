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
