/** Statements. */
JB.module('pg.jsVisualize.parts.InterpreterStatements', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { kindOf, truthy, inspect } = V;
  const { Thrown, Env, NORMAL } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterOperatorExpressions = JB.require('pg.jsVisualize.parts.InterpreterOperatorExpressions');

  class InterpreterStatements extends InterpreterOperatorExpressions {
    *exec(node, env) {
      const top = this.top;
      if (top && top.tag !== 'native') top.line = node.line;
      switch (node.type) {
        case 'Empty': case 'FunctionDecl': return NORMAL;
        case 'VarDecl': {
          for (const d of node.decls) {
            const value = d.init ? yield* this.eval(d.init, env, d.name) : undefined;
            if (node.kind === 'var') { const b = env.lookup(d.name); if (d.init) b.value = value; }
            else { const b = env.vars.get(d.name) || env.declare(d.name, node.kind, undefined, false); b.value = value; b.init = true; }
            if (top) top.line = d.line;
            this.snap('declare', { name: d.name, kind: node.kind, value: inspect(value), type: kindOf(value), hasInit: !!d.init }, d.line);
          }
          return NORMAL;
        }
        case 'ExprStmt': {
          const before = this.steps.length;
          const e = node.expr;
          const v = yield* this.eval(e, env);
          if (top) top.line = node.line;
          if (e.type === 'Assign' || e.type === 'Update') {
            const target = e.type === 'Assign' ? e.target : e.arg;
            const now = e.type === 'Assign' && e.op === '=' ? v : yield* this.eval(target, env);
            this.snap('assign', { target: this.text(target, 40), op: e.op, value: inspect(now), type: kindOf(now) }, node.line);
          } else if (this.steps.length === before) {
            this.snap('expr', { code: this.text(e), value: inspect(v), type: kindOf(v) }, node.line);
          }
          return NORMAL;
        }
        case 'Return': {
          const value = node.arg ? yield* this.eval(node.arg, env) : undefined;
          if (top) top.line = node.line;
          return { type: 'return', value };
        }
        case 'If': {
          const t = truthy(yield* this.eval(node.test, env));
          if (top) top.line = node.line;
          this.snap('branch', { code: this.text(node.test, 48), result: t, hasElse: !!node.alt }, node.line);
          if (t) return yield* this.execChild(node.cons, env);
          if (node.alt) return yield* this.execChild(node.alt, env);
          return NORMAL;
        }
        case 'Block': return yield* this.execStatements(node.body, new Env(env, 'block'));
        case 'For': return yield* this.execFor(node, env);
        case 'ForOf': case 'ForIn': return yield* this.execForOf(node, env);
        case 'While': case 'DoWhile': {
          let iter = 0;
          for (;;) {
            if (node.type === 'While' || iter > 0) {
              const t = truthy(yield* this.eval(node.test, env));
              if (top) top.line = node.line;
              this.snap('loop-test', { code: this.text(node.test, 48), result: t, iter: iter + 1, loop: node.type === 'While' ? 'while' : 'do…while' }, node.type === 'While' ? node.line : node.endLine);
              if (!t) return NORMAL;
            }
            iter++;
            const c = yield* this.execChild(node.body, env);
            if (c.type === 'break') return NORMAL;
            if (c.type === 'return') return c;
          }
        }
        case 'Break': return { type: 'break' };
        case 'Continue': return { type: 'continue' };
        case 'Throw': {
          const v = yield* this.eval(node.arg, env);
          if (top) top.line = node.line;
          this.snap('throw', { value: this.errText(v) }, node.line);
          throw new Thrown(v, node.line);
        }
        case 'Try': return yield* this.execTry(node, env);
        default: throw new Error('Unknown statement ' + node.type);
      }
    }
  }

  return InterpreterStatements;
});
