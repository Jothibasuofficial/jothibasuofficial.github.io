/** then, catch, finally and foreign thenables. */
JB.module('pg.jsVisualize.parts.InterpreterThenables', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, Native, VPromise, isCallable, fnLabel } = V;
  const { clip, Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterPromises = JB.require('pg.jsVisualize.parts.InterpreterPromises');

  class InterpreterThenables extends InterpreterPromises {
    *thenableJob(p, thenable, thenFn, line) {
      if (thenable instanceof VPromise) {
        this.addReaction(thenable, { internal: true, kind: 'adopt', label: 'settle promise #' + p.id, line, onFulfilled: (v) => this.settle(p, 'fulfilled', v, { line }), onRejected: (e) => this.settle(p, 'rejected', e, { line }) });
        return;
      }
      const res = this.resolvingFn(p, 'resolve'), rej = this.resolvingFn(p, 'reject');
      p.resolved = false;
      try { yield* this.callValue(thenFn, thenable, [res, rej], null, { tag: 'microtask', frameName: 'then()' }); } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.rejectPromise(p, e.value, { line });
      }
    }

    settle(p, state, value, meta) {
      if (p.state !== 'pending') return;
      p.state = state; p.value = value;
      const rs = p.reactions; p.reactions = [];
      rs.forEach((r) => this.queueReaction(r, state, value));
      if (state === 'rejected' && !p.handled) this.rejections.push(p);
      const user = !!(meta && meta.user);
      if ((user || rs.length) && !(meta && meta.quiet)) {
        this.snap('settle', { id: p.id, state, value: this.errText(value), queued: rs.length, user, by: (meta && meta.by) || '' }, (meta && meta.line) || this.line);
      }
    }

    resolvingFn(p, kind) {
      return this.alloc(new Native(kind, (I, _t, args, node) => {
        const line = node ? node.line : I.line;
        if (kind === 'resolve') I.resolvePromise(p, args[0], { user: true, line });
        else I.rejectPromise(p, args[0], { user: true, line });
        return undefined;
      }, { frame: true }));
    }

    /** then / catch / finally share one registration path. */
    registerThen(p, method, args, node) {
      const derived = this.newPromise();
      const line = node ? node.line : this.line;
      const nameOf = (f, fallback) => (f instanceof Closure && f.name ? f.name + '()' : fallback);
      let r;
      if (method === 'finally') {
        const l = nameOf(args[0], 'finally callback');
        r = { kind: 'finally', onFinally: args[0], derived, line: this.fnLine(args[0], line), label: l };
      } else {
        const onF = method === 'then' && isCallable(args[0]) ? args[0] : undefined;
        const onR = method === 'catch' ? (isCallable(args[0]) ? args[0] : undefined) : isCallable(args[1]) ? args[1] : undefined;
        const okName = nameOf(onF, 'then callback'), errName = nameOf(onR, 'catch callback');
        r = {
          kind: 'reaction', onFulfilled: onF, onRejected: onR, derived, line: this.fnLine(onF || onR, line),
          label: okName, labelOk: onF ? okName : 'pass-through (no then handler)', labelErr: onR ? errName : 'pass-through (no catch handler)',
          frameOk: okName, frameErr: errName,
        };
      }
      this.addReaction(p, r);
      const handler = method === 'catch' ? args[0] : args[0];
      this.snap('then-register', { method, id: p.id, state: p.state, label: r.label, derived: derived.id, handler: isCallable(handler) ? clip(fnLabel(handler), 30) : 'undefined' }, line);
      return derived;
    }

    fnLine(f, fallback) { return f instanceof Closure ? f.node.line : fallback; }
  }

  return InterpreterThenables;
});
