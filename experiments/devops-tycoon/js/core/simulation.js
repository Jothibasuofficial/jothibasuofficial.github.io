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
