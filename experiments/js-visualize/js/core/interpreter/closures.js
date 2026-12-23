/** Running functions the visitor wrote. */
JB.module('pg.jsVisualize.parts.InterpreterClosures', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { kindOf, inspect } = V;
  const { clip, Env } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterProperties = JB.require('pg.jsVisualize.parts.InterpreterProperties');

  class InterpreterClosures extends InterpreterProperties {
    *callClosure(fn, thisVal, args, node, opts) {
      if (this.stack.length >= this.opts.maxDepth) throw this.thrown('RangeError', 'Maximum call stack size exceeded', node);
      const n = fn.node;
      const name = this.frameName(fn, opts);
      const env = new Env(fn.env, 'function', name);
      if (!fn.isArrow) { env.hasThis = true; env.thisVal = thisVal; }
      const frame = this.pushFrame({ name, tag: opts.tag || 'call', env, line: n.line, fn });
      this.stats.calls++;
      try {
        if (n.type === 'Function' && n.name && !n.inferred && !n.isArrow && !n.isMethod) env.declare(n.name, 'function', fn);
        for (let k = 0; k < n.params.length; k++) {
          const p = n.params[k];
          let v = args[k];
          if (v === undefined && p.def) v = yield* this.eval(p.def, env, p.name);
          env.declare(p.name, 'param', v);
        }
        if (n.rest) env.declare(n.rest, 'param', this.alloc(args.slice(n.params.length)));
      } catch (e) { this.popFrame(frame); throw e; }
      const argText = args.map((a) => clip(inspect(a, { depth: 1, max: 4 }), 24)).join(', ');
      if (fn.isAsync) return this.startAsync(fn, frame, env, argText, opts);
      this.snap('call', { name, args: argText, via: opts.tag || 'call', isNew: !!opts.isNew }, n.line);
      let result;
      try { result = yield* this.execBody(fn, env, frame); } catch (e) { this.popFrame(frame); throw e; }
      this.snap('return', { name, value: inspect(result), type: kindOf(result), isNew: !!opts.isNew }, frame.line);
      this.popFrame(frame);
      return result;
    }

    *execBody(fn, env, frame) {
      const n = fn.node;
      if (n.isExpr) { frame.line = n.body.line; return yield* this.eval(n.body, env); }
      this.hoistFunctionScope(n.body.body, env);
      const c = yield* this.execStatements(n.body.body, env);
      if (c.type === 'return') return c.value;
      frame.line = n.body.endLine;
      return undefined;
    }
  }

  return InterpreterClosures;
});
