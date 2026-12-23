/** Background music. */
JB.module('pg.kineticXox.parts.SynthMusic', (JB) => {
  const SynthEffects = JB.require('pg.kineticXox.parts.SynthEffects');

  class SynthMusic extends SynthEffects {
    setMusic(on) { this.music = !!on; if (this.music) this._restartMusic(); else this._stopMusic(); return this.music; }
    setTrack(i) { const t = this.seq.setTrack(i); this._restartMusic(); return t; }
    setTempo(t) { const v = this.seq.setTempo(t); this._restartMusic(); return v; }

    /* ------------------------------------------------------------ music */
    _restartMusic() {
      this._stopMusic();
      if (!this.ctx || !this.music || this.muted) return;
      this.nextTime = this.ctx.currentTime + 0.08;
      this._schedule();
    }

    _stopMusic() {
      this._timers.forEach(clearTimeout);
      this._timers.clear();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this._voices.forEach((v) => {
        try { v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, 0.015); v.osc.stop(now + 0.08); } catch (e) { /* already stopped */ }
      });
      this._voices.clear();
    }

    _schedule() {
      if (!this.ctx || !this.music || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.nextTime < now) this.nextTime = now + 0.05;   // recovered from a stall
      while (this.nextTime < now + this.cfg.audio.lookahead) {
        const ph = this.seq.next(this.nextTime);
        this._playPhrase(ph);
        this.nextTime = ph.end;
      }
    }
  }

  return SynthMusic;
});
