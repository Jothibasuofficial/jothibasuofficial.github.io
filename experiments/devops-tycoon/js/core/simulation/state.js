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
