/**
 * Instrumenter: rewrites a JavaScript program so that running it reports its
 * memory after every statement. Pure (string in, string + metadata out).
 *
 * Strategy (token-aware, line-based, deliberately small):
 *   1. split lines into statements ("chunks") using bracket depth from the lexer,
 *      so brackets inside strings, templates and comments are ignored;
 *   2. in "deep" mode, recurse into multi-line function bodies (each call pushes a
 *      frame) and control blocks (if / for / while / do / try), so loops and calls
 *      are traced line by line; "shallow" mode traces only top-level statements;
 *   3. after each statement emit `;__rt.t(id);`, wrap function bodies with
 *      `__rt.enter(id, snapshot)` ... `finally { __rt.leave() }`, and turn
 *      `return expr` into `return __rt.ret(id, (expr))`.
 * Snapshots are closures created inside each scope, so they read the real
 * bindings (shadowing, closures, TDZ all behave exactly like the engine).
 */
JB.module('pg.stackVsHeap.instrumenter', (JB) => {
  const { patternNames, declaredNames, analyse } = JB.require('pg.stackVsHeap.parts.InstrumenterNames');
  const { snapshotFn } = JB.require('pg.stackVsHeap.parts.InstrumenterKit');
  const InstrumenterEmit = JB.require('pg.stackVsHeap.parts.InstrumenterEmit');

  function instrument(source, opts) { return new Instrumenter(source, opts).run(); }

  /** Rewrites one program so that every statement reports to the tracer. */
  class Instrumenter extends InstrumenterEmit {
    run() {
      const mode = (this.opts && this.opts.mode) || 'deep';
      this.deep = mode === 'deep';
      this.src = String(this.source == null ? '' : this.source).replace(/\r\n?/g, '\n');
      const { lines, info } = analyse(this.src);
      Object.assign(this, { lines, info });
      this.chunks = [{ id: 0, kind: 'program', line: 0, endLine: 0, snippet: '(program start)', name: 'global', label: 'global', params: [], hoisted: [], declares: [] }];

      this.offsets = [0];
      for (let i = 0; i < this.lines.length; i++) this.offsets.push(this.offsets[i] + this.lines[i].length + 1);

      const root = { inBlock: false, fn: false, names: new Set(), hoisted: new Set() };
      const body = this.emit(1, this.lines.length, root);
      root.hoisted.forEach((n) => root.names.add(n));
      this.chunks[0].hoisted = [...root.hoisted];
      const code = "'use strict';\n__rt.enter(0, " + snapshotFn(root.names) + ');\n' + body;
      return { code, chunks: this.chunks, mode, globals: [...root.names] };
    }
  }

  return { instrument, analyse, patternNames, declaredNames, snapshotFn };
});
