/**
 * Synth: the arena's Web Audio engine. Nothing is created until unlock() is
 * called from a user gesture (browser autoplay rules, and good manners).
 *   master gain -> analyser (for the scope) -> destination
 * Music: a lookahead scheduler pulls phrases from the pure Sequencer and plays
 * them against the audio clock (drift-free at any tempo).
 * Emits: 'status' (waiting|online|muted|unsupported), 'note' { swara, tone },
 *        'phrase', 'fx' { kind, label }
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.Synth', function (JB) {
    const Component = JB.require('core.Component');
    const Sequencer = JB.require('pg.kineticXox.Sequencer');

    class Synth extends Component {
      static defaults = { config: null, tracks: null, sfx: null };

      init() {
        this.cfg = this.opts.config;
        this.sfx = this.opts.sfx;
        this.seq = new Sequencer(this.opts.tracks, { minTempo: this.cfg.audio.tempo.min, maxTempo: this.cfg.audio.tempo.max });
        this.ctx = null;
        this.master = null;
        this.analyser = null;
        this.muted = false;
        this.music = true;
        this.nextTime = 0;
        this._voices = new Set();
        this._timers = new Set();
        this.addCleanup(() => { this._stopMusic(); if (this.ctx) this.ctx.close(); });
      }

      get unlocked() { return !!this.ctx; }
      get status() { return this._unsupported ? 'unsupported' : !this.ctx ? 'waiting' : this.muted ? 'muted' : 'online'; }
      get running() { return !!this.ctx && this.ctx.state === 'running'; }

      /** Create the audio graph. Must be called from a user gesture. Idempotent. */
      unlock() {
        if (this.ctx) { if (!this.muted && this.ctx.state === 'suspended') this.ctx.resume().then(() => this._restartMusic(), () => {}); return true; }
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AC) { this._unsupported = true; this.emit('status', this.status); return false; }
        try { this.ctx = new AC(); } catch (e) { this._unsupported = true; this.emit('status', this.status); return false; }
        const ctx = this.ctx;
        this.master = ctx.createGain();
        this.master.gain.setValueAtTime(this.cfg.audio.master, ctx.currentTime);
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 1024;
        this.analyser.smoothingTimeConstant = 0.6;
        this.master.connect(this.analyser);
        this.analyser.connect(ctx.destination);

        this.interval(() => this._schedule(), this.cfg.audio.tick);
        this.listen(document, 'visibilitychange', () => {
          if (!this.ctx) return;
          if (document.hidden) { this._stopMusic(); this.ctx.suspend(); }
          else if (!this.muted) this.ctx.resume().then(() => this._restartMusic(), () => {});
        });
        if (this.muted) ctx.suspend();
        else if (ctx.state === 'suspended') ctx.resume().then(() => this._restartMusic(), () => {});
        this._restartMusic();
        this.emit('status', this.status);
        return true;
      }

      setMuted(on) {
        this.muted = !!on;
        if (this.ctx) {
          if (this.muted) { this._stopMusic(); this.ctx.suspend(); }
          else this.ctx.resume().then(() => this._restartMusic(), () => {});
        }
        this.emit('status', this.status);
        return this.muted;
      }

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
    return Synth;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
