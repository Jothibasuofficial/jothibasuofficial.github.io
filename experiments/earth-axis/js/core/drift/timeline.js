/** A year that can be played. */
JB.module('pg.earthAxis.parts.DriftTimeline', (JB) => {
  const Emitter = JB.require('core.Emitter');

  /**
   * Timeline: year playback engine.
   *   const tl = new Timeline({ from: 1900, to: 2025, year: 2025, speed: 15 });
   *   tl.on('change', ({ year }) => ...); tl.play(); tl.tick(dt);
   * Events: change {year, playing}, play, pause, end, span {from, to}
   */
  class Timeline extends Emitter {
    constructor(opts) {
      super();
      const o = Object.assign({ from: 1900, to: 2025, speed: 10 }, opts);
      this.from = o.from; this.to = o.to; this.speed = o.speed;
      this.year = this._clamp(o.year == null ? o.to : o.year);
      this.playing = false;
    }
    _clamp(y) { return Math.max(this.from, Math.min(this.to, y)); }
    get progress() { return this.to === this.from ? 1 : (this.year - this.from) / (this.to - this.from); }
    get atEnd() { return this.year >= this.to - 1e-9; }

    setYear(y) {
      const v = this._clamp(Number(y));
      if (!Number.isFinite(v) || Math.abs(v - this.year) < 1e-9) return false;
      this.year = v;
      this.emit('change', { year: v, playing: this.playing });
      return true;
    }
    /** Move by whole years from the current (rounded) year. */
    step(delta) { return this.setYear(Math.round(this.year) + delta); }
    setSpeed(yps) { if (yps > 0) this.speed = yps; return this.speed; }

    setSpan(from, to) {
      if (!(to > from)) throw new RangeError('Timeline span must have to > from');
      this.from = from; this.to = to;
      this.emit('span', { from, to });
      const y = this._clamp(this.year);
      if (y !== this.year) { this.year = y; this.emit('change', { year: y, playing: this.playing }); }
    }

    play() {
      if (this.playing) return false;
      if (this.atEnd) this.setYear(this.from);
      this.playing = true;
      this.emit('play', { year: this.year });
      return true;
    }
    pause() {
      if (!this.playing) return false;
      this.playing = false;
      this.emit('pause', { year: this.year });
      return true;
    }
    toggle() { return this.playing ? (this.pause(), false) : (this.play(), true); }

    /** Advance playback by dt seconds. Stops (and emits 'end') at the last year. */
    tick(dt) {
      if (!this.playing || !(dt > 0)) return this.year;
      const next = Math.min(this.to, this.year + this.speed * dt);
      this.setYear(next);
      if (next >= this.to) { this.playing = false; this.emit('pause', { year: this.year }); this.emit('end', { year: this.year }); }
      return this.year;
    }
  }

  return { Timeline };
});
