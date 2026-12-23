/** Where in the trace we are. */
JB.module('pg.osiModel.parts.TransmissionPosition', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const { clamp } = JB.require('math');
  const { STATES } = JB.require('pg.osiModel.parts.TransmissionKit');

  class TransmissionPosition extends Emitter {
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

  return TransmissionPosition;
});
