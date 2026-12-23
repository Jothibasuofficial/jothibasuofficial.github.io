/**
 * Synth: the arena's Web Audio engine. Nothing is created until unlock() is
 * called from a user gesture (browser autoplay rules, and good manners).
 *   master gain -> analyser (for the scope) -> destination
 * Music: a lookahead scheduler pulls phrases from the pure Sequencer and plays
 * them against the audio clock (drift-free at any tempo).
 * Emits: 'status' (waiting|online|muted|unsupported), 'note' { swara, tone },
 *        'phrase', 'fx' { kind, label }
 */
JB.module('pg.kineticXox.Synth', (JB) => {
  const Sequencer = JB.require('pg.kineticXox.Sequencer');
  const SynthMusic = JB.require('pg.kineticXox.parts.SynthMusic');

  class Synth extends SynthMusic {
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
  }
  return Synth;
});
