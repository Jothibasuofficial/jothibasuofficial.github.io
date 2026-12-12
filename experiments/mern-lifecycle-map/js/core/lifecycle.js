/**
 * Lifecycle: the playback state machine for one scenario. DOM-free and
 * deterministic: time only moves when the caller passes milliseconds to
 * advance(), so tests (and the UI's shared ticker) drive it identically.
 *
 *   status: idle → running ⇄ paused → complete   (play() from complete restarts)
 *
 * Events
 *   'load'     scenario                 a scenario was loaded (time reset to 0)
 *   'change'   state()                  anything observable changed
 *   'step'     { index, prev, direction, step, playing }   the current step changed
 *   'play' | 'pause' ({ auto })         playback toggled (auto = paused at a step boundary)
 *   'complete' world                    reached the end while playing
 *   'speed'    speed
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.Lifecycle', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const TL = JB.require('pg.mernLifecycleMap.timeline');
    const { worldAt } = JB.require('pg.mernLifecycleMap.world');
    const SPEEDS = JB.require('pg.mernLifecycleMap.copy').speeds;

    class Lifecycle extends Emitter {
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

      static get SPEEDS() { return SPEEDS.slice(); }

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

      play() {
        if (this.playing) return this;
        if (this.status === 'complete') this._set(0);
        this.playing = true;
        this.emit('play');
        this.emit('change', this.state());
        return this;
      }

      pause(auto) {
        if (!this.playing) return this;
        this.playing = false;
        this.emit('pause', { auto: !!auto });
        this.emit('change', this.state());
        return this;
      }

      toggle() { return this.playing ? this.pause() : this.play(); }

      /** Move time forward by `ms` of wall-clock (scaled by speed). No-op unless playing. */
      advance(ms) {
        if (!this.playing || !(ms > 0)) return this;
        let next = this.t + ms * this.speed;
        let autoStop = false;
        if (this.autoPause) {
          const b = TL.nextBoundary(this.tl, this.t);
          if (next >= b - TL.EPS && b < this.total - TL.EPS) { next = b; autoStop = true; }
        }
        const done = next >= this.total - TL.EPS;
        this._set(Math.min(next, this.total));
        if (done) {
          this.playing = false;
          this.emit('change', this.state());
          this.emit('complete', this.world());
        } else if (autoStop) this.pause(true);
        return this;
      }

      /** Jump to time t (ms). Keeps the current play state. */
      seek(t) { this._set(Math.min(this.total, Math.max(0, Number(t) || 0))); return this; }

      /** Pause and land at the end of step i (its effects fully visible). -1 = standby. */
      seekStep(i) {
        this.pause();
        const n = Math.max(-1, Math.min(this.count - 1, Math.trunc(i)));
        this._set(n < 0 ? 0 : this.tl[n].end);
        return this;
      }

      stepForward() { this.pause(); this._set(TL.nextBoundary(this.tl, this.t)); return this; }
      stepBack() { this.pause(); this._set(TL.prevBoundary(this.tl, this.t)); return this; }
      reset() { this.playing = false; this._set(0, true); return this; }
      end() { this.pause(); this._set(this.total); return this; }

      setSpeed(x) {
        if (!SPEEDS.includes(x)) throw new RangeError('Unsupported speed ' + x);
        if (x === this.speed) return this;
        this.speed = x;
        this.emit('speed', x);
        this.emit('change', this.state());
        return this;
      }

      /** Next speed in the list (wraps). */
      cycleSpeed() { return this.setSpeed(SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]); }

      setAutoPause(on) {
        this.autoPause = !!on;
        this.emit('change', this.state());
        return this;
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
    return Lifecycle;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
