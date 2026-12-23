/** Values to and from JSON. */
JB.module('pg.jsVisualize.parts.InterpreterJson', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isCallable, isPlain, isError } = V;
  const InterpreterEventLoop = JB.require('pg.jsVisualize.parts.InterpreterEventLoop');

  class InterpreterJson extends InterpreterEventLoop {
    jsonStringify(v, indent) {
      const conv = (x, seen) => {
        if (x === undefined || isCallable(x)) return undefined;
        if (x instanceof VPromise) return {};
        if (Array.isArray(x)) { if (seen.has(x)) throw this.thrown('TypeError', 'Converting circular structure to JSON'); seen.add(x); const r = x.map((e) => { const c = conv(e, seen); return c === undefined ? null : c; }); seen.delete(x); return r; }
        if (isPlain(x)) { if (seen.has(x)) throw this.thrown('TypeError', 'Converting circular structure to JSON'); seen.add(x); const r = {}; (isError(x) ? [] : Object.keys(x)).forEach((k) => { const c = conv(x[k], seen); if (c !== undefined) r[k] = c; }); seen.delete(x); return r; }
        return x;
      };
      const out = JSON.stringify(conv(v, new Set()), null, typeof indent === 'number' ? indent : typeof indent === 'string' ? indent : undefined);
      return out;
    }

    fromNative(x) {
      if (Array.isArray(x)) return this.alloc(x.map((e) => this.fromNative(e)));
      if (x && typeof x === 'object') { const o = this.alloc(Object.create(null)); Object.keys(x).forEach((k) => { o[k] = this.fromNative(x[k]); }); return o; }
      return x;
    }
  }

  return InterpreterJson;
});
