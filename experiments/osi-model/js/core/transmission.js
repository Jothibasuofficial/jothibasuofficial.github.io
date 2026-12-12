/**
 * Transmission: the playback state machine for a timeline of steps.
 * Time is injected through tick(dtMs) (the UI feeds it from JB.core.ticker), so the
 * machine is deterministic and has no timers, no DOM and no animation code.
 *
 * States:  idle ──play──▶ playing ──(last step ends)──▶ done
 *            ▲   ◀─pause/play─▶ paused   ◀── stepping (plays ONE step, then pauses)
 *            └──────────── reset ──────────────┘
 *
 * Events:
 *   'step'     { index, step, prev, direction: 1 | -1, instant }   entering a step
 *              (instant = true for seeks / step-back: render without transitions)
 *   'progress' { index, step, t }                                   t ∈ [0, 1] within the step
 *   'state'    { state, prev }
 *   'done'     {}            'reset' {}          'speed' speed       'load' { steps }
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.Transmission', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const { clamp } = JB.require('math');
    const STATES = ['idle', 'playing', 'stepping', 'paused', 'done'];

    class Transmission extends Emitter {
      constructor(steps, opts) {
        super();
        this.speed = (opts && opts.speed) || 1;
        this.state = 'idle';
        this.load(steps || []);
      }

      load(steps) {
        this.steps = steps.slice();
        this.index = -1;
        this.elapsed = 0;
        this._set('idle');
        this.emit('load', { steps: this.steps });
        return this;
      }

      get step() { return this.steps[this.index] || null; }
      get last() { return this.steps.length - 1; }
      get t() { const s = this.step; return s ? clamp(this.elapsed / s.duration, 0, 1) : 0; }
      get total() { return this.steps.reduce((n, s) => n + s.duration, 0); }
      get running() { return this.state === 'playing' || this.state === 'stepping'; }

      /** Fraction of the whole round trip completed (0..1). */
      get progress() {
        if (this.index < 0) return 0;
        let before = 0;
        for (let i = 0; i < this.index; i++) before += this.steps[i].duration;
        return this.total ? clamp((before + Math.min(this.elapsed, this.step.duration)) / this.total, 0, 1) : 0;
      }

      play() {
        if (!this.steps.length || this.state === 'playing') return false;
        if (this.state === 'done') this.reset();
        if (this.index < 0) this._enter(0, 1, false);
        else if (this.t >= 1) {
          if (this.index >= this.last) { this._set('done'); return false; }
          this._enter(this.index + 1, 1, false);
        }
        this._set('playing');
        return true;
      }

      pause() {
        if (!this.running) return false;
        this._set('paused');
        return true;
      }

      toggle() { return this.state === 'playing' ? this.pause() : this.play(); }

      /** Advance one step and play just that step. */
      next() {
        if (!this.steps.length || this.index >= this.last) return false;
        this._enter(this.index + 1, 1, false);
        this._set('stepping');
        return true;
      }

      /** Go back one step, shown in its settled (finished) state. */
      prev() {
        if (this.index <= 0) { const had = this.index >= 0; this.reset(); return had; }
        this._enter(this.index - 1, -1, true);
        this._set('paused');
        return true;
      }

      /** Jump to step i in its settled state (-1 = before the first step). */
      seek(i) {
        i = clamp(Math.round(i), -1, this.last);
        if (i < 0) { this.reset(); return this; }
        const wasPlaying = this.state === 'playing';
        this._enter(i, i >= this.index ? 1 : -1, true);
        this._set(i === this.last ? 'done' : wasPlaying ? 'playing' : 'paused');
        return this;
      }

      reset() {
        this.index = -1;
        this.elapsed = 0;
        this._set('idle');
        this.emit('reset', {});
        return this;
      }

      setSpeed(x) {
        if (!(x > 0) || !isFinite(x)) throw new RangeError('Transmission.setSpeed: speed must be a positive number');
        this.speed = x;
        this.emit('speed', x);
        return this;
      }

      /** Advance simulated time by dtMs real milliseconds (scaled by speed). */
      tick(dtMs) {
        if (!this.running || !this.step) return;
        this.elapsed += Math.max(0, dtMs) * this.speed;
        let s = this.step;
        while (this.elapsed >= s.duration) {
          if (this.state === 'stepping' || this.index >= this.last) {
            this.elapsed = s.duration;
            this._progress();
            if (this.index >= this.last) { this._set('done'); this.emit('done', {}); }
            else this._set('paused');
            return;
          }
          const carry = this.elapsed - s.duration;
          this._enter(this.index + 1, 1, false);
          this.elapsed = carry;
          s = this.step;
        }
        this._progress();
      }

      _enter(i, direction, instant) {
        const prev = this.step;
        this.index = i;
        this.elapsed = instant ? this.steps[i].duration : 0;
        this.emit('step', { index: i, step: this.steps[i], prev, direction, instant: !!instant });
        this._progress();
      }

      _progress() { this.emit('progress', { index: this.index, step: this.step, t: this.t }); }

      _set(state) {
        if (!STATES.includes(state)) throw new RangeError('Unknown state ' + state);
        if (state === this.state) return;
        const prev = this.state;
        this.state = state;
        this.emit('state', { state, prev });
      }
    }

    Transmission.STATES = STATES;
    return Transmission;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
