/** async functions: run to an await, then continue as a microtask. */
JB.module('pg.jsVisualize.parts.InterpreterAsync', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { kindOf, inspect } = V;
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterCalls = JB.require('pg.jsVisualize.parts.InterpreterCalls');

  class InterpreterAsync extends InterpreterCalls {
    /* ---------- async functions ---------- */
    startAsync(fn, frame, env, argText, opts) {
      const promise = this.newPromise();
      frame.promise = promise;
      frame.gen = this.execBody(fn, env, frame);
      this.snap('call', { name: frame.name, args: argText, via: opts.tag || 'call', async: true, id: promise.id }, fn.node.line);
      this.stepAsync(frame, 'next', undefined);
      return promise;
    }

    stepAsync(frame, mode, value) {
      let r;
      try {
        r = mode === 'next' ? frame.gen.next(value) : frame.gen.throw(new Thrown(value, frame.line));
      } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.snap('async-throw', { name: frame.name, error: this.errText(e.value), id: frame.promise.id }, frame.line);
        this.popFrame(frame);
        this.rejectPromise(frame.promise, e.value, { line: frame.line });
        return;
      }
      if (r.done) {
        this.snap('return', { name: frame.name, value: inspect(r.value), type: kindOf(r.value), async: true, id: frame.promise.id }, frame.line);
        this.popFrame(frame);
        this.resolvePromise(frame.promise, r.value, { line: frame.line, by: frame.name });
        return;
      }
      const awaited = r.value.await;
      const line = r.value.node.line;
      this.popFrame(frame);
      this.addReaction(awaited, {
        internal: true, kind: 'await', label: frame.name.replace(/\(\)$/, '') + '() resumes', line,
        onFulfilled: (v) => this.resumeAsync(frame, 'next', v),
        onRejected: (e) => this.resumeAsync(frame, 'throw', e),
      });
      this.snap('await', { name: frame.name, value: inspect(awaited, { depth: 1 }), state: awaited.state, id: awaited.id }, line);
    }

    resumeAsync(frame, mode, value) {
      frame.tag = 'microtask';
      this.pushFrame(frame);
      this.snap('resume', { name: frame.name, value: this.errText(value), mode }, frame.line);
      this.stepAsync(frame, mode, value);
    }
  }

  return InterpreterAsync;
});
