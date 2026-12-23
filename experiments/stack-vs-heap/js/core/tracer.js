/**
 * MemoryTracer: compiles a program with the Instrumenter, runs it, and records
 * one immutable memory snapshot per executed statement.
 * DOM-free and deterministic for deterministic programs: object ids and heap
 * addresses come from allocation order, never from timers or randomness.
 *
 *   const tracer = new MemoryTracer();
 *   tracer.on('trace', (t) => ...);
 *   const trace = tracer.run('let a = [1]; let b = a;');
 *   trace.steps[2].frames[0].slots   // [{ name: 'a', value: { kind: 'ref', ref: 1 } }, { name: 'b', ... }]
 *
 * A step:  { index, kind: start|call|stmt|return|error, line, endLine, snippet,
 *            frames: [{ fid, name, label, base, size, slots: [{ name, address, value }] }],
 *            heap: { id: { id, kind, label, address, size, fields: [{ key, value }], more } },
 *            order: [ids in BFS order], depth: { id: hops from the stack }, returnValue?, error? }
 * A value: { kind: 'prim', type, display }  |  { kind: 'ref', ref: id }
 */
JB.module('pg.stackVsHeap.MemoryTracer', (JB) => {
  const config = JB.require('pg.stackVsHeap.config');
  const { instrument } = JB.require('pg.stackVsHeap.instrumenter');
  const { record } = JB.require('pg.stackVsHeap.parts.TracerRecording');
  const { hex, primDisplay, formatValue } = JB.require('pg.stackVsHeap.parts.TracerFormat');
  const MemoryTracerDescribe = JB.require('pg.stackVsHeap.parts.TracerDescribe');

  class MemoryTracer extends MemoryTracerDescribe {
    constructor(opts) {
      super();
      this.opts = Object.assign({}, config.limits, config.memory, opts);
    }

    /** Compile with deep instrumentation, falling back to shallow, then to the real syntax error. */
    compile(source) {
      for (const mode of ['deep', 'shallow']) {
        const inst = instrument(source, { mode });
        try { return Object.assign(inst, { fn: new Function('__rt', 'console', inst.code) }); } catch (e) { /* try the next mode */ }
      }
      try { new Function("'use strict';\n" + source); } catch (e) { return { error: { name: e.name, message: e.message, line: this.locateSyntaxError(source) } }; }
      return { error: { name: 'Error', message: 'This program could not be instrumented. Try splitting long statements onto separate lines.', line: null } };
    }

    /** Best-effort line of a syntax error: the first top-level statement that does not compile alone. */
    locateSyntaxError(source) {
      const inst = instrument(source, { mode: 'shallow' });
      const lines = String(source).split('\n');
      for (const c of inst.chunks.slice(1)) {
        const text = lines.slice(c.line - 1, c.endLine).join('\n');
        try { new Function("'use strict';\n" + text); } catch (e) { if (!/return/.test(e.message)) return c.line; }
      }
      return null;
    }

    run(source) {
      const prog = this.compile(source);
      if (prog.error) {
        const trace = { ok: false, steps: [], error: Object.assign({ phase: 'compile' }, prog.error), truncated: false, console: [], mode: null, chunks: [] };
        this.last = trace;
        this.emit('trace', trace);
        return trace;
      }
      const trace = record(this, prog);
      this.last = trace;
      this.emit('trace', trace);
      return trace;
    }
  }

  MemoryTracer.formatValue = formatValue;
  MemoryTracer.primDisplay = primDisplay;
  MemoryTracer.hex = hex;
  return MemoryTracer;
});
