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
