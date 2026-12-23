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
JB.module('pg.osiModel.Transmission', (JB) => {
  const { STATES } = JB.require('pg.osiModel.parts.TransmissionKit');
  const TransmissionPosition = JB.require('pg.osiModel.parts.TransmissionPosition');

  class Transmission extends TransmissionPosition {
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
  }

  Transmission.STATES = STATES;
  return Transmission;
});
