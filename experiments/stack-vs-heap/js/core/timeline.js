/**
 * Timeline: a cursor over a trace plus the garbage-collection policy.
 * Pure and DOM-free. The tracer records only reachable objects per step; the
 * timeline derives which earlier objects are now unreachable ("garbage") and
 * whether they have been reclaimed yet:
 *   - auto GC:   an object is shown as garbage on the step it became unreachable,
 *                and reclaimed on the next step;
 *   - manual GC: garbage accumulates until sweep() runs at the current step.
 * Scrubbing backwards is time travel: earlier steps show what they showed before.
 *
 *   const tl = new Timeline(); tl.load(trace); tl.on('change', ({ index }) => render(tl.view(index)));
 */
JB.module('pg.stackVsHeap.Timeline', (JB) => {
  const TimelineView = JB.require('pg.stackVsHeap.parts.TimelineView');

  class Timeline extends TimelineView {
    constructor(opts) {
      super();
      this.autoGC = !opts || opts.autoGC !== false;
      this.reset();
    }

    reset() {
      this.trace = null; this.steps = []; this.index = 0; this.sweeps = [];
      this._reach = new Map(); this._cache = new Map();
    }

    load(trace) {
      this.reset();
      this.trace = trace;
      this.steps = (trace && trace.steps) || [];
      this.steps.forEach((s, i) => s.order.forEach((id) => {
        if (!this._reach.has(id)) this._reach.set(id, []);
        this._reach.get(id).push(i);
      }));
      this.emit('load', { size: this.size });
      this.emit('change', { index: 0, prev: -1, reason: 'load' });
      return this;
    }

    get size() { return this.steps.length; }
    get atStart() { return this.index <= 0; }
    get atEnd() { return this.index >= this.size - 1; }

    go(i, reason) {
      if (!this.size) return false;
      const next = Math.max(0, Math.min(this.size - 1, i | 0));
      if (next === this.index) return false;
      const prev = this.index;
      this.index = next;
      this.emit('change', { index: next, prev, reason: reason || 'seek' });
      return true;
    }
    next() { return this.go(this.index + 1, 'next'); }
    prev() { return this.go(this.index - 1, 'prev'); }
    first() { return this.go(0, 'first'); }
    last() { return this.go(this.size - 1, 'last'); }

    /** Human paths that reference object `id` in view `v`, e.g. ['person', '#2.person']. */
    static referrers(v, id) {
      const out = [];
      v.frames.forEach((f, fi) => f.slots.forEach((s) => {
        if (s.value.kind === 'ref' && s.value.ref === id) out.push(fi === 0 || fi === v.frames.length - 1 ? s.name : f.name + '.' + s.name);
      }));
      v.nodes.forEach((n) => n.fields.forEach((fl) => { if (fl.value.kind === 'ref' && fl.value.ref === id) out.push('#' + n.id + (n.kind === 'array' ? '[' + fl.key + ']' : '.' + fl.key)); }));
      return out;
    }
  }
  return Timeline;
});
