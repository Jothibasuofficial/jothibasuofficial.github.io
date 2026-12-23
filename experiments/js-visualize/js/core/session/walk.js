/** A traced program and the position in it. */
JB.module('pg.jsVisualize.parts.SessionWalk', (JB) => {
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

  return { Session };
});
