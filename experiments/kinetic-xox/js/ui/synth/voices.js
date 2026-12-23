/** Sounds and phrases. */
JB.module('pg.kineticXox.parts.SynthVoices', (JB) => {
  const Component = JB.require('core.Component');

  class SynthVoices extends Component {
    _at(time, fn) {
      const ms = Math.max(0, (time - this.ctx.currentTime) * 1000);
      const id = setTimeout(() => { this._timers.delete(id); fn(); }, ms);
      this._timers.add(id);
    }

    _voice(type, freq, t0, t1, peak, cutoff, q) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, t0);
      filter.Q.value = q;
      osc.connect(filter); filter.connect(gain); gain.connect(this.master);
      const v = { osc, gain };
      this._voices.add(v);
      osc.onended = () => this._voices.delete(v);
      osc.start(t0);
      osc.stop(t1);
      return v;
    }

    _playPhrase(ph) {
      const voice = ph.voice;
      ph.notes.forEach((n) => {
        const v = this._voice(voice.type, n.freq, n.time, n.time + n.dur + 0.1, 0.04, voice.cutoff, voice.q);
        v.gain.gain.setValueAtTime(0, n.time);
        v.gain.gain.linearRampToValueAtTime(0.04, n.time + 0.02);
        v.gain.gain.exponentialRampToValueAtTime(0.0001, n.time + n.dur * 0.9);
        this._at(n.time, () => this.emit('note', { swara: n.swara, tone: ph.tone, index: n.index }));
      });
      ph.drones.forEach((d) => {
        const v = this._voice('sine', d.freq, d.start, d.end + 0.1, 0.02, 150, 1);
        const g = v.gain.gain;
        g.setValueAtTime(0, d.start);
        g.linearRampToValueAtTime(0.02, d.start + Math.min(0.4, ph.length / 2));
        g.setValueAtTime(0.02, Math.max(d.start + 0.41, d.end - 0.2));
        g.linearRampToValueAtTime(0, d.end + 0.05);
      });
      this._at(ph.start, () => this.emit('phrase', { track: ph.track, phrase: ph.phrase }));
    }

    /* ------------------------------------------------------------ sound effects */
    _sfxReady() { return !!this.ctx && !this.muted; }

    _sweep(type, from, to, dur, peak, curve) {
      const ctx = this.ctx, t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      if (curve === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
      else osc.frequency.linearRampToValueAtTime(to, t + dur);
      gain.gain.setValueAtTime(peak, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain); gain.connect(this.master);
      osc.start(t); osc.stop(t + dur);
    }
  }

  return SynthVoices;
});
