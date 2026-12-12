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
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.MemoryTracer', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const config = JB.require('pg.stackVsHeap.config');
    const { instrument } = JB.require('pg.stackVsHeap.instrumenter');

    const HALT = { svhHalt: true, toString: () => 'Step limit reached' };
    const hex = (n) => '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
    const align = (n, a) => Math.ceil(n / a) * a;

    /** Display a primitive the way a developer would read it. */
    function primDisplay(v, maxString) {
      const t = v === null ? 'null' : typeof v;
      let d;
      if (t === 'string') { const s = v.length > maxString ? v.slice(0, maxString - 1) + '…' : v; d = JSON.stringify(s); }
      else if (t === 'number') d = Object.is(v, -0) ? '-0' : String(v);
      else if (t === 'bigint') d = String(v) + 'n';
      else if (t === 'symbol') d = v.toString();
      else d = String(v);
      return { kind: 'prim', type: t, display: d };
    }

    /** Circular-safe, length-capped text for console output. */
    function formatValue(v, depth) {
      if (typeof v === 'string') return v;
      if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return primDisplay(v, 80).display;
      if (typeof v === 'function') return 'ƒ ' + (v.name || 'anonymous');
      const seen = new WeakSet();
      try {
        const s = JSON.stringify(v, (k, x) => {
          if (typeof x === 'bigint') return String(x) + 'n';
          if (typeof x === 'function') return 'ƒ ' + (x.name || 'anonymous');
          if (x && typeof x === 'object') { if (seen.has(x)) return '[Circular]'; seen.add(x); }
          return x;
        });
        return (s === undefined ? String(v) : s).slice(0, depth || 200);
      } catch (e) { return Object.prototype.toString.call(v); }
    }

    function kindOf(v) {
      if (typeof v === 'function') { try { return /^class[\s{]/.test(Function.prototype.toString.call(v)) ? 'class' : 'function'; } catch (e) { return 'function'; } }
      if (Array.isArray(v)) return 'array';
      if (typeof Map !== 'undefined' && v instanceof Map) return 'map';
      if (typeof Set !== 'undefined' && v instanceof Set) return 'set';
      if (v instanceof Date) return 'date';
      return 'object';
    }

    class MemoryTracer extends Emitter {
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
        const o = this.opts;
        const prog = this.compile(source);
        if (prog.error) {
          const trace = { ok: false, steps: [], error: Object.assign({ phase: 'compile' }, prog.error), truncated: false, console: [], mode: null, chunks: [] };
          this.last = trace;
          this.emit('trace', trace);
          return trace;
        }
        const chunks = prog.chunks;
        const steps = [], frames = [], logs = [];
        const ids = new Map(), alloc = new Map();
        let nextId = 0, heapCursor = o.heapBase, fid = 0, cur = 0, halted = false, truncated = false;

        const idOf = (v) => {
          let id = ids.get(v);
          if (!id) {
            id = ++nextId;
            ids.set(v, id);
            alloc.set(id, { address: heapCursor });
            heapCursor += align(Math.max(this.sizeOf(kindOf(v), v), o.align), o.align);
          }
          return id;
        };

        const snapshot = (kind, chunk, extra) => {
          const heap = {}, order = [], depth = {}, queue = [];
          let heapTruncated = false;
          const encode = (v, d) => {
            if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return primDisplay(v, o.maxString);
            const id = idOf(v);
            if (!(id in depth)) {
              if (order.length >= o.maxObjects) { heapTruncated = true; return { kind: 'ref', ref: id }; }
              depth[id] = d; order.push(id); queue.push([v, id, d]);
            }
            return { kind: 'ref', ref: id };
          };
          let addr = o.stackBase;
          const outFrames = frames.map((f) => {
            let vals = {};
            try { vals = f.snap() || {}; } catch (e) { vals = {}; }
            const names = [...f.declared].filter((n) => Object.prototype.hasOwnProperty.call(vals, n));
            const base = addr;
            const slots = names.map((name, k) => ({ name, address: hex(base - o.frameHeader - (k + 1) * o.word), value: encode(vals[name], 1) }));
            const size = o.frameHeader + o.word * slots.length;
            addr -= size;
            return { fid: f.fid, name: f.name, label: f.label, line: f.line, base: hex(base), size, slots };
          });
          const step = { index: steps.length, kind, line: chunk ? chunk.line : 0, endLine: chunk ? chunk.endLine : 0, snippet: chunk ? chunk.snippet : '', chunkId: chunk ? chunk.id : 0, frames: outFrames, heap, order, depth, consoleCount: logs.length };
          if (extra && 'returnValue' in extra) step.returnValue = encode(extra.returnValue, 1);
          if (extra && extra.error) step.error = extra.error;
          while (queue.length) {
            const [v, id, d] = queue.shift();
            heap[id] = this.describe(v, id, alloc.get(id).address, (x) => encode(x, d + 1));
          }
          if (heapTruncated) step.heapTruncated = true;
          return step;
        };

        const record = (kind, chunk, extra) => {
          if (halted) throw HALT;
          if (steps.length >= o.maxSteps) { halted = truncated = true; throw HALT; }
          steps.push(snapshot(kind, chunk, extra));
        };

        const rt = {
          enter(id, snap) {
            const c = chunks[id];
            frames.push({ fid: ++fid, name: c.name, label: c.label, line: c.line, snap, declared: new Set([].concat(c.params || [], c.hoisted || [])) });
            record(id === 0 ? 'start' : 'call', c);
          },
          leave() { frames.pop(); },
          at(id) { cur = id; },
          t(id) {
            const c = chunks[id];
            const f = frames[frames.length - 1];
            if (f) (c.declares || []).forEach((n) => f.declared.add(n));
            record('stmt', c);
          },
          ret(id, value) { record('return', chunks[id], { returnValue: value }); return value; },
        };
        const log = (level) => (...args) => { logs.push({ level, text: args.map((a) => formatValue(a)).join(' '), step: steps.length }); };
        const fakeConsole = { log: log('log'), info: log('info'), warn: log('warn'), error: log('error'), debug: log('log'), table: log('log'), dir: log('log') };

        let error = null;
        try { prog.fn(rt, fakeConsole); } catch (e) {
          if (e !== HALT) {
            const c = chunks[cur] || null;
            error = { phase: 'runtime', name: (e && e.name) || 'Error', message: (e && e.message) || String(e), line: c && c.line ? c.line : null };
            halted = false;
            if (steps.length < o.maxSteps + 1) steps.push(snapshot('error', c && c.line ? c : null, { error }));
          }
        }
        frames.length = 0;
        const trace = { ok: !error, steps, error, truncated, console: logs, mode: prog.mode, chunks, objectCount: nextId };
        this.last = trace;
        this.emit('trace', trace);
        return trace;
      }

      /** Shallow, immutable description of one heap block; child values are encoded by `enc`. */
      describe(v, id, address, enc) {
        const o = this.opts;
        const kind = kindOf(v);
        const fields = [];
        let more = 0, label;
        const add = (key, get) => {
          if (fields.length >= o.maxFields) { more++; return; }
          let value;
          try { value = enc(get()); } catch (e) { value = { kind: 'prim', type: 'error', display: '⚠ getter threw' }; }
          fields.push({ key: String(key), value });
        };
        try {
          if (kind === 'array') {
            label = 'Array(' + v.length + ')';
            for (let i = 0; i < v.length; i++) { if (fields.length >= o.maxFields) { more = v.length - i; break; } if (i in v) add(i, () => v[i]); else fields.push({ key: String(i), value: { kind: 'prim', type: 'empty', display: 'empty' } }); }
          } else if (kind === 'map') {
            label = 'Map(' + v.size + ')';
            v.forEach((val, key) => add(typeof key === 'object' && key ? '{…}' : primDisplay(key, 12).display, () => val));
          } else if (kind === 'set') {
            label = 'Set(' + v.size + ')';
            let i = 0; v.forEach((val) => add(i++, () => val));
          } else if (kind === 'date') {
            label = 'Date';
            fields.push({ key: 'time', value: primDisplay(isNaN(v) ? 'Invalid Date' : v.toISOString(), 30) });
          } else {
            if (kind === 'function') label = 'ƒ ' + (v.name || 'anonymous');
            else if (kind === 'class') label = 'class ' + (v.name || 'anonymous');
            else { const proto = Object.getPrototypeOf(v); const ctor = proto && proto.constructor && proto.constructor.name; label = proto === null ? 'Object (null proto)' : ctor && ctor !== 'Object' ? ctor : 'Object'; }
            Object.keys(v).forEach((k) => add(k, () => v[k]));
          }
        } catch (e) { label = label || 'Object'; }
        return { id, kind, label, address: hex(address), size: this.sizeOf(kind, v), fields, more };
      }

      /** Rough 64-bit size model (see data/config.js). */
      sizeOf(kind, v) {
        const o = this.opts;
        try {
          if (kind === 'function' || kind === 'class') return o.functionSize;
          if (kind === 'array') return o.objectHeader + o.word * v.length;
          if (kind === 'map' || kind === 'set') return o.objectHeader * 2 + o.collectionEntry * v.size;
          if (kind === 'date') return o.objectHeader + o.word;
          return o.objectHeader + o.word * Object.keys(v).length;
        } catch (e) { return o.objectHeader; }
      }
    }

    MemoryTracer.formatValue = formatValue;
    MemoryTracer.primDisplay = primDisplay;
    MemoryTracer.hex = hex;
    return MemoryTracer;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
