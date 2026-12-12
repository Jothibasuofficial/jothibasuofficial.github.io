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
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.Timeline', function (JB) {
    const Emitter = JB.require('core.Emitter');

    class Timeline extends Emitter {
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

      setAutoGC(on) {
        if (this.autoGC === !!on) return false;
        this.autoGC = !!on;
        this._cache.clear();
        this.emit('change', { index: this.index, prev: this.index, reason: 'policy' });
        return true;
      }

      /** Reclaim every unreachable object visible at the current step. Returns the reclaimed objects. */
      sweep() {
        const v = this.view(this.index);
        if (!v.garbage.length) return [];
        this.sweeps.push(this.index);
        this._cache.clear();
        this.emit('sweep', { index: this.index, objects: v.garbage });
        this.emit('change', { index: this.index, prev: this.index, reason: 'sweep' });
        return v.garbage;
      }

      /** Last step before `i` where object `id` was reachable (or -1). */
      lastReach(id, i) {
        const r = this._reach.get(id) || [];
        let best = -1;
        for (let k = 0; k < r.length && r[k] < i; k++) best = r[k];
        return best;
      }

      isSwept(since, i) {
        if (this.autoGC && i > since) return true;
        return this.sweeps.some((p) => p >= since && p <= i);
      }

      /** Everything a renderer needs for step `i`: frames, live + garbage nodes, links, stats. */
      view(i) {
        if (i == null) i = this.index;
        if (!this.size) return null;
        if (this._cache.has(i)) return this._cache.get(i);
        const step = this.steps[i];
        const live = step.order.map((id) => Object.assign({}, step.heap[id], { state: 'live', depth: step.depth[id] }));
        const garbage = [];
        this._reach.forEach((reach, id) => {
          if (reach[0] >= i || step.heap[id]) return;
          const j = this.lastReach(id, i);
          if (j < 0) return;
          const since = j + 1;
          if (this.isSwept(since, i)) return;
          garbage.push(Object.assign({}, this.steps[j].heap[id], { state: 'garbage', depth: this.steps[j].depth[id] || 1, since }));
        });
        garbage.sort((a, b) => a.id - b.id);
        const nodes = live.concat(garbage);
        const visible = new Set(nodes.map((n) => n.id));
        const links = [];
        step.frames.forEach((f) => f.slots.forEach((s) => {
          if (s.value.kind === 'ref' && visible.has(s.value.ref)) links.push({ key: 's:' + f.fid + ':' + s.name, from: { type: 'slot', fid: f.fid, name: s.name }, to: s.value.ref, kind: 'stack' });
        }));
        if (step.returnValue && step.returnValue.kind === 'ref' && visible.has(step.returnValue.ref)) {
          const top = step.frames[step.frames.length - 1];
          links.push({ key: 'r:' + (top ? top.fid : 0), from: { type: 'return', fid: top ? top.fid : 0 }, to: step.returnValue.ref, kind: 'stack' });
        }
        nodes.forEach((n) => n.fields.forEach((fl) => {
          if (fl.value.kind === 'ref' && visible.has(fl.value.ref)) links.push({ key: 'h:' + n.id + ':' + fl.key, from: { type: 'field', id: n.id, key: fl.key }, to: fl.value.ref, kind: n.state === 'garbage' ? 'dead' : 'heap' });
        }));
        const sum = (list) => list.reduce((s, n) => s + n.size, 0);
        const stats = {
          frames: step.frames.length,
          slots: step.frames.reduce((s, f) => s + f.slots.length, 0),
          stackBytes: step.frames.reduce((s, f) => s + f.size, 0),
          heapBytes: sum(live), garbageBytes: sum(garbage),
          liveCount: live.length, garbageCount: garbage.length,
        };
        const v = { index: i, size: this.size, step, frames: step.frames, live, garbage, nodes, links, stats };
        this._cache.set(i, v);
        return v;
      }

      /** Human paths that reference object `id` in view `v`, e.g. ['person', '#2.person']. */
      static referrers(v, id) {
        const out = [];
        v.frames.forEach((f, fi) => f.slots.forEach((s) => {
          if (s.value.kind === 'ref' && s.value.ref === id) out.push(fi === 0 || fi === v.frames.length - 1 ? s.name : f.name + '.' + s.name);
        }));
        v.nodes.forEach((n) => n.fields.forEach((fl) => { if (fl.value.kind === 'ref' && fl.value.ref === id) out.push('#' + n.id + (n.kind === 'array' ? '[' + fl.key + ']' : '.' + fl.key)); }));
        return out;
      }

      /** Largest live heap over the whole trace (used to scale meters). */
      peakHeap() {
        let peak = 0;
        for (let i = 0; i < this.size; i++) { const v = this.view(i); peak = Math.max(peak, v.stats.heapBytes + v.stats.garbageBytes); }
        return peak;
      }
    }
    return Timeline;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
