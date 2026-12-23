/** The Promise constructor and its combinators. */
JB.module('pg.jsVisualize.parts.InterpreterBuiltinPromise', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isCallable, inspect } = V;
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterMethods = JB.require('pg.jsVisualize.parts.InterpreterMethods');

  class InterpreterBuiltinPromise extends InterpreterMethods {
    builtinPromise(lib) {
      /* ---------- Promise ---------- */
      lib.PromiseCtor = lib.nat('Promise', null, {
        ctorOnly: true,
        construct: function* (I2, args, node) {
          const exec = args[0];
          if (!isCallable(exec)) throw I2.thrown('TypeError', 'Promise resolver ' + inspect(exec) + ' is not a function', node);
          const p = I2.newPromise();
          I2.snap('promise-new', { id: p.id }, node.line);
          try {
            yield* I2.callValue(exec, undefined, [I2.resolvingFn(p, 'resolve'), I2.resolvingFn(p, 'reject')], node, { frameName: 'executor', tag: 'call' });
          } catch (e) {
            if (!(e instanceof Thrown)) throw e;
            I2.rejectPromise(p, e.value, { user: true, line: node.line });
          }
          return p;
        },
      });
      lib.PromiseCtor.props.resolve = lib.nat('resolve', (I2, _t, args) => I2.promiseResolve(args[0]));
      lib.PromiseCtor.props.reject = lib.nat('reject', (I2, _t, args) => { const p = I2.newPromise(); I2.rejectPromise(p, args[0], { quiet: true }); return p; });
      const combinator = (name) => lib.nat(name, (I2, _t, args, node) => {
        const list = args[0];
        if (!Array.isArray(list)) throw I2.thrown('TypeError', inspect(list) + ' is not iterable (Promise.' + name + ' needs an array here)', node);
        const result = I2.newPromise();
        const values = I2.alloc(new Array(list.length));
        let remaining = list.length;
        const line = node ? node.line : I2.line;
        if (!remaining && name !== 'race') I2.resolvePromise(result, values, { line });
        list.forEach((item, k) => {
          const p = I2.promiseResolve(item);
          I2.addReaction(p, {
            internal: true, kind: 'reaction', label: 'Promise.' + name + ' [' + k + ']', line,
            onFulfilled: (v) => {
              if (name === 'race') { I2.resolvePromise(result, v, { line }); return; }
              if (name === 'allSettled') { const o = I2.alloc(Object.create(null)); o.status = 'fulfilled'; o.value = v; values[k] = o; } else values[k] = v;
              if (--remaining === 0) I2.resolvePromise(result, values, { line });
            },
            onRejected: (e) => {
              if (name === 'allSettled') { const o = I2.alloc(Object.create(null)); o.status = 'rejected'; o.reason = e; values[k] = o; if (--remaining === 0) I2.resolvePromise(result, values, { line }); return; }
              I2.rejectPromise(result, e, { line });
            },
          });
        });
        return result;
      });
      ['all', 'race', 'allSettled'].forEach((n) => { lib.PromiseCtor.props[n] = combinator(n); });
    }
  }

  return InterpreterBuiltinPromise;
});
