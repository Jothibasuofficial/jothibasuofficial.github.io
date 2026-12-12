/**
 * Session: owns one traced run (the timeline of steps) and the cursor into it.
 * AutoPlayer: advances a Session on a schedule (injected, so tests are deterministic).
 * Both are pure Emitters; views subscribe to 'load' | 'step' | 'clear' and
 * 'play' | 'pause' | 'end' | 'speed'.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.session', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const Interpreter = JB.require('pg.jsVisualize.Interpreter');
    const { clamp } = JB.require('math');

    class Session extends Emitter {
      constructor(opts) {
        super();
        this.opts = Object.assign({ maxSteps: 2500 }, opts);
        this.steps = []; this.index = -1; this.error = null; this.limited = false; this.source = '';
      }

      /** Trace `source`. Returns { ok, error, total }. Emits 'load' then the first 'step'. */
      load(source) {
        const r = new Interpreter({ maxSteps: this.opts.maxSteps }).run(source);
        this.source = source;
        this.steps = r.steps; this.error = r.error; this.limited = r.limited;
        this.index = -1;
        this.emit('load', { steps: this.steps, error: this.error, limited: this.limited, total: this.steps.length });
        if (this.steps.length) this.go(0);
        return { ok: !this.error, error: this.error, total: this.steps.length, limited: this.limited };
      }

      clear() { this.steps = []; this.index = -1; this.error = null; this.limited = false; this.emit('clear'); }

      get total() { return this.steps.length; }
      get current() { return this.steps[this.index] || null; }
      get loaded() { return this.steps.length > 0; }
      get canNext() { return this.index < this.steps.length - 1; }
      get canPrev() { return this.index > 0; }
      get atEnd() { return this.loaded && !this.canNext; }

      go(i) {
        if (!this.steps.length) return false;
        const next = clamp(Math.round(i), 0, this.steps.length - 1);
        if (next === this.index) return false;
        const prev = this.index;
        this.index = next;
        this.emit('step', { step: this.steps[next], prevStep: this.steps[prev] || null, index: next, prev, total: this.steps.length, direction: next > prev ? 1 : -1 });
        return true;
      }
      next() { return this.go(this.index + 1); }
      prev() { return this.go(this.index - 1); }
      first() { return this.go(0); }
      last() { return this.go(this.steps.length - 1); }
    }

    class AutoPlayer extends Emitter {
      /**
       * @param {Session} session
       * @param {{ schedule?: (fn, ms) => any, cancel?: (id) => void, base?: number }} [opts]
       */
      constructor(session, opts) {
        super();
        this.session = session;
        this.opts = Object.assign({ base: 1500, schedule: (fn, ms) => setTimeout(fn, ms), cancel: (id) => clearTimeout(id) }, opts);
        this.speed = 1; this.playing = false; this.timer = null;
      }
      get interval() { return Math.round(this.opts.base / this.speed); }

      play() {
        if (!this.session.loaded) return false;
        if (this.session.atEnd) this.session.first();
        if (this.playing) return true;
        this.playing = true;
        this.emit('play');
        this._schedule();
        return true;
      }
      pause(reason) {
        if (!this.playing) return false;
        this.playing = false;
        if (this.timer != null) this.opts.cancel(this.timer);
        this.timer = null;
        this.emit('pause', reason || 'user');
        return true;
      }
      toggle() { return this.playing ? (this.pause(), false) : this.play(); }

      setSpeed(s) {
        this.speed = s > 0 ? s : 1;
        this.emit('speed', this.speed);
        if (this.playing) { this.opts.cancel(this.timer); this._schedule(); }
      }

      _schedule() {
        this.timer = this.opts.schedule(() => this._tick(), this.interval);
      }
      _tick() {
        this.timer = null;
        if (!this.playing) return;
        if (this.session.canNext) this.session.next();
        if (this.session.canNext) this._schedule();
        else { this.pause('end'); this.emit('end'); }
      }
    }

    return { Session, AutoPlayer };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
