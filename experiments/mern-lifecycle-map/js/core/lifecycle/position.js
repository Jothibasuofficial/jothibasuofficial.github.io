/** Where in the story we are. */
JB.module('pg.mernLifecycleMap.parts.LifecyclePosition', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const TL = JB.require('pg.mernLifecycleMap.timeline');
  const { worldAt } = JB.require('pg.mernLifecycleMap.world');
  const SPEEDS = JB.require('pg.mernLifecycleMap.copy').speeds;

  class LifecyclePosition extends Emitter {
    constructor(scenarios, opts) {
      super();
      const o = Object.assign({ scenario: null, speed: 1, autoPause: false }, opts);
      if (!scenarios || !scenarios.length) throw new Error('Lifecycle needs at least one scenario');
      this.scenarios = scenarios;
      this.speed = SPEEDS.includes(o.speed) ? o.speed : 1;
      this.autoPause = !!o.autoPause;
      this.playing = false;
      this.t = 0;
      this._cache = null;
      this.load(o.scenario && this.has(o.scenario) ? o.scenario : scenarios[0].id);
    }

    has(id) { return this.scenarios.some((s) => s.id === id); }

    load(id) {
      const sc = this.scenarios.find((s) => s.id === id);
      if (!sc) throw new RangeError('Unknown scenario "' + id + '"');
      this.scenario = sc;
      this.tl = TL.build(sc.steps);
      this.playing = false;
      this.t = 0;
      this._cache = null;
      this.emit('load', sc);
      this.emit('change', this.state());
      return this;
    }

    get total() { return TL.total(this.tl); }
    get index() { return TL.indexAt(this.tl, this.t); }
    get count() { return this.scenario.steps.length; }
    get status() {
      if (this.playing) return 'running';
      if (this.t >= this.total - TL.EPS) return 'complete';
      return this.t <= TL.EPS ? 'idle' : 'paused';
    }

    /** Snapshot for views (cheap; the world is computed lazily). */
    state() {
      return { scenario: this.scenario.id, t: this.t, total: this.total, index: this.index, count: this.count, status: this.status, playing: this.playing, speed: this.speed, autoPause: this.autoPause };
    }

    /** Full derived world at the current time (memoised per t). */
    world() {
      if (!this._cache || this._cache.t !== this.t || this._cache.scenario !== this.scenario.id) this._cache = worldAt(this.scenario, this.tl, this.t);
      return this._cache;
    }

    /** The world at the end of the current step (used when motion is reduced: no in-between frames). */
    settledWorld() {
      const i = this.index;
      return i < 0 ? this.world() : worldAt(this.scenario, this.tl, this.tl[i].end);
    }

    /** First step handled by `node` (or -1). */
    firstStepAt(node) {
      return this.scenario.steps.findIndex((s) => (s.node || s.to) === node);
    }

    _set(t, force) {
      const prev = this.index;
      const changed = t !== this.t;
      this.t = t;
      const idx = this.index;
      if (idx !== prev) this.emit('step', { index: idx, prev, direction: idx > prev ? 1 : -1, step: idx >= 0 ? this.scenario.steps[idx] : null, playing: this.playing });
      if (changed || force) this.emit('change', this.state());
    }
  }

  return LifecyclePosition;
});
