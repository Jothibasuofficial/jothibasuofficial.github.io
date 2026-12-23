/** Promises: settling and reactions. */
JB.module('pg.jsVisualize.parts.InterpreterPromises', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isCallable, isPlain, makeError, inspect } = V;
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterAsync = JB.require('pg.jsVisualize.parts.InterpreterAsync');

  class InterpreterPromises extends InterpreterAsync {
    /* =====================================================================
     * Promises (spec-shaped: reactions become PromiseReactionJobs)
     * =================================================================== */
    newPromise() { const p = new VPromise(++this.seq.promise); this.alloc(p); return p; }

    promiseResolve(v) {
      if (v instanceof VPromise) return v;
      const p = this.newPromise();
      this.resolvePromise(p, v, { quiet: true });
      return p;
    }

    enqueueMicro(job) { job.id = ++this.seq.job; this.micro.push(job); return job; }

    addReaction(p, r) {
      p.handled = true;
      if (p.state === 'pending') p.reactions.push(r);
      else this.queueReaction(r, p.state, p.value);
    }

    queueReaction(r, state, value) {
      const label = r.kind === 'reaction' || r.kind === 'finally' ? (state === 'fulfilled' ? r.labelOk : r.labelErr) || r.label : r.label;
      this.enqueueMicro({ kind: r.kind, label, line: r.line, run: () => this.reactionJob(r, state, value) });
    }

    *reactionJob(r, state, value) {
      if (r.internal) { (state === 'fulfilled' ? r.onFulfilled : r.onRejected)(value); return; }
      if (r.kind === 'finally') {
        if (isCallable(r.onFinally)) {
          try { yield* this.callValue(r.onFinally, undefined, [], null, { tag: 'microtask', frameName: 'finally callback' }); } catch (e) {
            if (!(e instanceof Thrown)) throw e;
            this.rejectPromise(r.derived, e.value, { line: r.line }); return;
          }
        }
        if (state === 'fulfilled') this.resolvePromise(r.derived, value, { line: r.line }); else this.rejectPromise(r.derived, value, { line: r.line });
        return;
      }
      const handler = state === 'fulfilled' ? r.onFulfilled : r.onRejected;
      if (!isCallable(handler)) {
        if (state === 'fulfilled') this.resolvePromise(r.derived, value, { line: r.line }); else this.rejectPromise(r.derived, value, { line: r.line });
        return;
      }
      let out;
      try { out = yield* this.callValue(handler, undefined, [value], null, { tag: 'microtask', frameName: state === 'fulfilled' ? r.frameOk : r.frameErr }); } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.rejectPromise(r.derived, e.value, { line: r.line }); return;
      }
      this.resolvePromise(r.derived, out, { line: r.line });
    }

    resolvePromise(p, value, meta) {
      if (p.resolved) return;
      if (value === p) { this.rejectPromise(p, this.alloc(makeError('TypeError', 'Chaining cycle detected for promise #<Promise>')), meta); return; }
      p.resolved = true;
      const thenFn = isPlain(value) ? value.then : undefined;
      if (value instanceof VPromise || isCallable(thenFn)) {
        // NewPromiseResolveThenableJob: adopting another promise costs an extra microtask
        const line = (meta && meta.line) || this.line;
        this.enqueueMicro({ kind: 'thenable', label: 'adopt promise #' + (value instanceof VPromise ? value.id : '?') + ' → #' + p.id, line, run: () => this.thenableJob(p, value, thenFn, line) });
        if (meta && meta.user) this.snap('settle', { id: p.id, state: 'adopting', value: inspect(value, { depth: 1 }), queued: 1, user: true }, line);
        return;
      }
      this.settle(p, 'fulfilled', value, meta);
    }

    rejectPromise(p, reason, meta) {
      if (p.resolved) return;
      p.resolved = true;
      this.settle(p, 'rejected', reason, meta);
    }
  }

  return InterpreterPromises;
});
