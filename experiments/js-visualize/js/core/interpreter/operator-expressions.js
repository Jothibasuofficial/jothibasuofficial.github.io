/** Expressions built from operators. */
JB.module('pg.jsVisualize.parts.InterpreterOperatorExpressions', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isCallable, isObject, typeOf, toNum, truthy } = V;
  const InterpreterValuesExpressions = JB.require('pg.jsVisualize.parts.InterpreterValuesExpressions');

  class InterpreterOperatorExpressions extends InterpreterValuesExpressions {
    *evalUnary(node, env) {
      if (node.op === 'typeof' && node.arg.type === 'Ident') {
        const b = env.lookup(node.arg.name);
        if (!b) return 'undefined';
      }
      if (node.op === 'delete') {
        if (node.arg.type !== 'Member') return true;
        const obj = yield* this.eval(node.arg.object, env);
        const key = node.arg.computed ? this.propKey(yield* this.eval(node.arg.computed, env)) : node.arg.prop;
        if (isObject(obj) && !isCallable(obj)) delete obj[key];
        return true;
      }
      const v = yield* this.eval(node.arg, env);
      switch (node.op) {
        case 'typeof': return typeOf(v);
        case '!': return !truthy(v);
        case '-': return -toNum(v, this.src);
        case '+': return toNum(v, this.src);
        case '~': return ~toNum(v, this.src);
        case 'void': return undefined;
        default: throw new Error('op ' + node.op);
      }
    }

    *evalUpdate(node, env) {
      const old = toNum(yield* this.eval(node.arg, env), this.src);
      const nv = node.op === '++' ? old + 1 : old - 1;
      yield* this.assignTo(node.arg, env, nv);
      return node.prefix ? nv : old;
    }

    *evalBinary(node, env) {
      const a = yield* this.eval(node.left, env);
      const b = yield* this.eval(node.right, env);
      return this.binary(node.op, a, b, node);
    }

    *evalLogical(node, env) {
      const a = yield* this.eval(node.left, env);
      if (node.op === '&&') return truthy(a) ? yield* this.eval(node.right, env) : a;
      if (node.op === '||') return truthy(a) ? a : yield* this.eval(node.right, env);
      return a == null ? yield* this.eval(node.right, env) : a;
    }

    *evalCond(node, env) { return truthy(yield* this.eval(node.test, env)) ? yield* this.eval(node.cons, env) : yield* this.eval(node.alt, env); }

    *evalSequence(node, env) { let v; for (const e of node.exprs) v = yield* this.eval(e, env); return v; }

    *evalAssign(node, env) {
      const t = node.target;
      if (node.op === '=') {
        if (t.type === 'Ident') {
          const v = yield* this.eval(node.value, env, t.name);
          this.setVar(t.name, env, v, t);
          return v;
        }
        const obj = yield* this.eval(t.object, env);
        const key = t.computed ? this.propKey(yield* this.eval(t.computed, env)) : t.prop;
        const v = yield* this.eval(node.value, env);
        this.setProp(obj, key, v, t);
        return v;
      }
      if (node.op === '&&=' || node.op === '||=' || node.op === '??=') {
        const cur = yield* this.eval(t, env);
        const go = node.op === '&&=' ? truthy(cur) : node.op === '||=' ? !truthy(cur) : cur == null;
        if (!go) return cur;
        const v = yield* this.eval(node.value, env);
        yield* this.assignTo(t, env, v);
        return v;
      }
      let obj, key;
      let cur;
      if (t.type === 'Ident') cur = this.lookup(t.name, env, t).value;
      else {
        obj = yield* this.eval(t.object, env);
        key = t.computed ? this.propKey(yield* this.eval(t.computed, env)) : t.prop;
        cur = this.getProp(obj, key, t);
      }
      const rhs = yield* this.eval(node.value, env);
      const v = this.binary(node.op.slice(0, -1), cur, rhs, node);
      if (t.type === 'Ident') this.setVar(t.name, env, v, t); else this.setProp(obj, key, v, t);
      return v;
    }
  }

  return InterpreterOperatorExpressions;
});
