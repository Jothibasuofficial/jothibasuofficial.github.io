/** Shared by the parts of interpreter.js. */
JB.module('pg.jsVisualize.parts.InterpreterKit', () => {
  /** A JavaScript exception travelling through the interpreted program. */
  class Thrown { constructor(value, line) { this.value = value; this.line = line; } }
  /** Thrown when the step budget is exhausted (infinite loop guard). */
  class StepLimit {}
  const SHORT = { short: true }; // optional-chain short-circuit
  const NORMAL = { type: 'normal' };

  class Env {
    constructor(parent, kind, label) {
      this.parent = parent; this.kind = kind; this.label = label || '';
      this.vars = new Map(); this.id = Env.seq = (Env.seq || 0) + 1;
      this.hasThis = false; this.thisVal = undefined;
    }
    declare(name, kind, value, init) {
      const b = this.vars.get(name);
      if (b && kind === 'var') return b;
      const nb = { kind, value, init: init !== false };
      this.vars.set(name, nb);
      return nb;
    }
    lookup(name) { for (let e = this; e; e = e.parent) { const b = e.vars.get(name); if (b) return b; } return null; }
    /** CreatePerIterationEnvironment: copy loop bindings into a fresh scope. */
    copy() { const e = new Env(this.parent, this.kind, this.label); this.vars.forEach((b, k) => e.vars.set(k, Object.assign({}, b))); return e; }
  }

  const clip = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > (n || 60) ? s.slice(0, (n || 60) - 1) + '…' : s; };

  return { Thrown, StepLimit, SHORT, NORMAL, Env, clip };
});
