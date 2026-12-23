/** Sound effects of the game. */
JB.module('pg.kineticXox.parts.SynthEffects', (JB) => {
  const SynthVoices = JB.require('pg.kineticXox.parts.SynthVoices');

  class SynthEffects extends SynthVoices {
    /** Cursor whoosh: pitch rises with pointer speed (px per event). */
    hover(speed, label) {
      if (!this._sfxReady()) return false;
      const h = this.sfx.hover, f = h.base + speed * h.perPx;
      this._sweep(h.type, f, f * h.drop, h.dur, h.gain, 'exp');
      this.emit('fx', { kind: 'hover', label: label || 'X' });
      return true;
    }

    /** Low triangle thud on every placement and reset. */
    impact() {
      if (!this._sfxReady()) return false;
      const s = this.sfx.impact;
      this._sweep(s.type, s.from, s.to, s.dur, s.gain, 'linear');
      this.emit('fx', { kind: 'impact', label: 'SA' });
      return true;
    }

    _arp(def, kind, label) {
      if (!this._sfxReady()) return false;
      const t = this.ctx.currentTime;
      def.notes.forEach((f, i) => {
        const t0 = t + 0.05 + i * def.step;
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = def.type;
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(def.gain, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + def.dur);
        osc.connect(gain); gain.connect(this.master);
        osc.start(t0); osc.stop(t0 + def.dur + 0.02);
      });
      this.emit('fx', { kind, label });
      return true;
    }

    win() { return this._arp(this.sfx.win, 'win', 'SA↑'); }
    draw() { return this._arp(this.sfx.draw, 'draw', 'PA'); }

    deny() {
      if (!this._sfxReady()) return false;
      const s = this.sfx.deny;
      this._sweep(s.type, s.from, s.to, s.dur, s.gain, 'linear');
      return true;
    }
  }

  return SynthEffects;
});
