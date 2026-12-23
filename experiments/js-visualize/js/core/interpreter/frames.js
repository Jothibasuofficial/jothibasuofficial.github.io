/** Call frames, scopes and hoisting. */
JB.module('pg.jsVisualize.parts.InterpreterFrames', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure } = V;
  const InterpreterMemory = JB.require('pg.jsVisualize.parts.InterpreterMemory');

  class InterpreterFrames extends InterpreterMemory {
    /* =====================================================================
     * Frames, logging, errors
     * =================================================================== */
    pushFrame(f) {
      f.id = ++this.seq.frame;
      this.stack.push(f);
      if (this.stack.length > this.stats.maxDepth) this.stats.maxDepth = this.stack.length;
      return f;
    }
    popFrame(f) { const k = this.stack.lastIndexOf(f); if (k >= 0) this.stack.splice(k, 1); }

    /* =====================================================================
     * Hoisting
     * =================================================================== */
    /** `var` declarations are function-scoped: collect them from nested blocks (not nested functions). */
    hoistFunctionScope(body, env) {
      const names = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        switch (n.type) {
          case 'VarDecl': if (n.kind === 'var') n.decls.forEach((d) => { if (!env.vars.has(d.name)) { env.declare(d.name, 'var', undefined); names.push(d.name); } }); return;
          case 'ForOf': case 'ForIn': if (n.kind === 'var' && !env.vars.has(n.name)) { env.declare(n.name, 'var', undefined); names.push(n.name); } walk(n.body); return;
          case 'Block': n.body.forEach(walk); return;
          case 'If': walk(n.cons); walk(n.alt); return;
          case 'For': walk(n.init); walk(n.body); return;
          case 'While': case 'DoWhile': walk(n.body); return;
          case 'Try': walk(n.block); walk(n.handler); walk(n.finalizer); return;
          default:
        }
      };
      body.forEach(walk);
      return names;
    }

    /** let/const enter the TDZ; function declarations are fully initialised up front. */
    hoistBlock(body, env) {
      const out = [];
      body.forEach((s) => {
        if (s.type === 'VarDecl' && s.kind !== 'var') s.decls.forEach((d) => { env.declare(d.name, s.kind, undefined, false); out.push({ name: d.name, kind: s.kind }); });
        if (s.type === 'FunctionDecl') { env.declare(s.name, 'function', this.makeClosure(s, env, s.name)); out.push({ name: s.name, kind: 'function' }); }
      });
      return out;
    }

    makeClosure(node, env, name) {
      const fn = new Closure(node, env, name || node.name || '');
      return this.alloc(fn);
    }

    /* =====================================================================
     * Expressions
     * =================================================================== */
    lookup(name, env, node) {
      const b = env.lookup(name);
      if (!b) throw this.thrown('ReferenceError', name + ' is not defined', node);
      if (!b.init) throw this.thrown('ReferenceError', 'Cannot access \'' + name + '\' before initialization', node);
      return b;
    }

    frameName(fn, opts) {
      if (fn.name) return fn.name + '()';
      return opts.frameName || '(anonymous)';
    }
  }

  return InterpreterFrames;
});
