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
