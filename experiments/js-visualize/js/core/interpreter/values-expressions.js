/** Expressions that make values. */
JB.module('pg.jsVisualize.parts.InterpreterValuesExpressions', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isPlain, toStr } = V;
  const { SHORT } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterTimers = JB.require('pg.jsVisualize.parts.InterpreterTimers');

  class InterpreterValuesExpressions extends InterpreterTimers {
    /** Each kind of expression has its own method, named after it. */
    eval(node, env, nameHint) { return this['eval' + node.type](node, env, nameHint); }

    *evalLiteral(node) { return node.value; }

    *evalTemplate(node, env) {
      let s = node.quasis[0];
      for (let k = 0; k < node.exprs.length; k++) s += toStr(yield* this.eval(node.exprs[k], env), this.src) + node.quasis[k + 1];
      return s;
    }

    *evalIdent(node, env) { return this.lookup(node.name, env, node).value; }

    *evalThis(node, env) {
      for (let e = env; e; e = e.parent) if (e.hasThis) return e.thisVal;
      return undefined;
    }

    *evalArray(node, env) {
      const arr = [];
      for (const el of node.elements) {
        if (el === null) { arr.length++; continue; }
        if (el.type === 'Spread') { const v = yield* this.eval(el.arg, env); arr.push.apply(arr, this.spread(v, el)); }
        else arr.push(yield* this.eval(el, env));
      }
      return this.alloc(arr);
    }

    *evalObject(node, env) {
      const obj = Object.create(null);
      this.alloc(obj);
      for (const p of node.props) {
        if (p.kind === 'spread') { const v = yield* this.eval(p.value, env); if (Array.isArray(v) || typeof v === 'string') Array.from(v).forEach((x, k) => { obj[k] = x; }); else if (isPlain(v)) Object.keys(v).forEach((k) => { obj[k] = v[k]; }); continue; }
        const key = p.computed ? this.propKey(yield* this.eval(p.computed, env)) : p.key;
        obj[key] = yield* this.eval(p.value, env, key);
      }
      return obj;
    }

    *evalFunction(node, env, nameHint) {
      const fn = this.makeClosure(node, env, node.name || nameHint);
      if (node.isArrow) fn.thisVal = undefined;
      return fn;
    }

    *evalMember(node, env) {
      const obj = yield* this.eval(node.object, env);
      if (node.optional && obj == null) throw SHORT;
      const key = node.computed ? this.propKey(yield* this.eval(node.computed, env)) : node.prop;
      return this.getProp(obj, key, node);
    }

    *evalChain(node, env) {
      try { return yield* this.eval(node.expr, env); } catch (e) { if (e === SHORT) return undefined; throw e; }
    }

    *evalAwait(node, env) {
      const v = yield* this.eval(node.arg, env);
      const p = v instanceof VPromise ? v : this.promiseResolve(v);
      return yield { await: p, node };
    }

    *evalSpread(node) { throw this.thrown('SyntaxError', 'Unexpected spread', node); }
  }

  return InterpreterValuesExpressions;
});
