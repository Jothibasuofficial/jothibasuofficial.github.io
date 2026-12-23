/** Everything to draw at one step. */
JB.module('pg.stackVsHeap.parts.TimelineView', (JB) => {
  const TimelineCollector = JB.require('pg.stackVsHeap.parts.TimelineCollector');

  class TimelineView extends TimelineCollector {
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
  }

  return TimelineView;
});
