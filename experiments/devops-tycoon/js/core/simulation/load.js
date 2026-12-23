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
