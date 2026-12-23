/** Calling functions, native and user-written. */
JB.module('pg.jsVisualize.parts.InterpreterCalls', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, Native, PROTO, isCallable, isObject, inspect } = V;
  const { SHORT } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterClosures = JB.require('pg.jsVisualize.parts.InterpreterClosures');

  class InterpreterCalls extends InterpreterClosures {
    *evalArgs(list, env) {
      const out = [];
      for (const a of list) {
        if (a.type === 'Spread') out.push.apply(out, this.spread(yield* this.eval(a.arg, env), a));
        else out.push(yield* this.eval(a, env));
      }
      return out;
    }

    *evalCall(node, env) {
      const c = node.callee;
      let fn, thisVal;
      if (c.type === 'Member') {
        thisVal = yield* this.eval(c.object, env);
        if (c.optional && thisVal == null) throw SHORT;
        const key = c.computed ? this.propKey(yield* this.eval(c.computed, env)) : c.prop;
        fn = this.getProp(thisVal, key, c);
      } else {
        fn = yield* this.eval(c, env);
      }
      if (node.optional && fn == null) throw SHORT;
      const args = yield* this.evalArgs(node.args, env);
      if (!isCallable(fn)) throw this.thrown('TypeError', this.text(c, 40) + ' is not a function', node);
      return yield* this.callValue(fn, thisVal, args, node, {});
    }

    *evalNew(node, env) {
      const ctor = yield* this.eval(node.callee, env);
      const args = yield* this.evalArgs(node.args, env);
      if (ctor instanceof Native && ctor.construct) return yield* ctor.construct(this, args, node);
      if (ctor instanceof Closure && !ctor.isArrow && !ctor.isAsync && !ctor.node.isMethod) {
        const obj = this.alloc(Object.create(null));
        const proto = this.getProp(ctor, 'prototype', node);
        if (proto) PROTO.set(obj, proto);
        const r = yield* this.callClosure(ctor, obj, args, node, { isNew: true });
        return isObject(r) ? r : obj;
      }
      throw this.thrown('TypeError', this.text(node.callee, 30) + ' is not a constructor', node);
    }

    /* =====================================================================
     * Calls
     * =================================================================== */
    *callValue(fn, thisVal, args, node, opts) {
      if (fn instanceof Native) {
        if (fn.ctorOnly) throw this.thrown('TypeError', 'Class constructor ' + fn.name + ' cannot be invoked without \'new\'', node);
        let frame = null;
        if (fn.frame) frame = this.pushFrame({ name: fn.frameName || fn.name, tag: 'native', line: node ? node.line : this.line });
        try {
          return fn.gen ? yield* fn.impl(this, thisVal, args, node) : fn.impl(this, thisVal, args, node);
        } finally {
          if (frame) this.popFrame(frame);
        }
      }
      if (fn instanceof Closure) return yield* this.callClosure(fn, thisVal, args, node, opts || {});
      throw this.thrown('TypeError', inspect(fn) + ' is not a function', node);
    }
  }

  return InterpreterCalls;
});
