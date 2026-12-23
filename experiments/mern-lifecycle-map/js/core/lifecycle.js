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
JB.module('pg.mernLifecycleMap.Lifecycle', (JB) => {
  const TL = JB.require('pg.mernLifecycleMap.timeline');
  const SPEEDS = JB.require('pg.mernLifecycleMap.copy').speeds;
  const LifecyclePosition = JB.require('pg.mernLifecycleMap.parts.LifecyclePosition');

  class Lifecycle extends LifecyclePosition {
    static get SPEEDS() { return SPEEDS.slice(); }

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
  }
  return Lifecycle;
});
