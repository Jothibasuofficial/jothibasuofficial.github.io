/** Stack and heap at one moment. */
JB.module('pg.stackVsHeap.parts.RecordingSnapshot', (JB) => {
  const { hex, align, primDisplay, kindOf } = JB.require('pg.stackVsHeap.parts.TracerFormat');

  class RecordingSnapshot {
    constructor(tracer, prog) { this.tracer = tracer; this.prog = prog; }

    idOf(v) {
      let id = this.ids.get(v);
      if (!id) {
        id = ++this.nextId;
        this.ids.set(v, id);
        this.alloc.set(id, { address: this.heapCursor });
        this.heapCursor += align(Math.max(this.tracer.sizeOf(kindOf(v), v), this.o.align), this.o.align);
      }
      return id;
    }

    snapshot(kind, chunk, extra) {
      const heap = {}, order = [], depth = {}, queue = [];
      let heapTruncated = false;
      const encode = (v, d) => {
        if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return primDisplay(v, this.o.maxString);
        const id = this.idOf(v);
        if (!(id in depth)) {
          if (order.length >= this.o.maxObjects) { heapTruncated = true; return { kind: 'ref', ref: id }; }
          depth[id] = d; order.push(id); queue.push([v, id, d]);
        }
        return { kind: 'ref', ref: id };
      };
      let addr = this.o.stackBase;
      const outFrames = this.frames.map((f) => {
        let vals = {};
        try { vals = f.snap() || {}; } catch (e) { vals = {}; }
        const names = [...f.declared].filter((n) => Object.prototype.hasOwnProperty.call(vals, n));
        const base = addr;
        const slots = names.map((name, k) => ({ name, address: hex(base - this.o.frameHeader - (k + 1) * this.o.word), value: encode(vals[name], 1) }));
        const size = this.o.frameHeader + this.o.word * slots.length;
        addr -= size;
        return { fid: f.fid, name: f.name, label: f.label, line: f.line, base: hex(base), size, slots };
      });
      const shot = { index: this.steps.length, kind, line: chunk ? chunk.line : 0, endLine: chunk ? chunk.endLine : 0, snippet: chunk ? chunk.snippet : '', chunkId: chunk ? chunk.id : 0, frames: outFrames, heap, order, depth, consoleCount: this.logs.length };
      if (extra && 'returnValue' in extra) shot.returnValue = encode(extra.returnValue, 1);
      if (extra && extra.error) shot.error = extra.error;
      while (queue.length) {
        const [v, id, d] = queue.shift();
        heap[id] = this.tracer.describe(v, id, this.alloc.get(id).address, (x) => encode(x, d + 1));
      }
      if (heapTruncated) shot.heapTruncated = true;
      return shot;
    }
  }

  return RecordingSnapshot;
});
