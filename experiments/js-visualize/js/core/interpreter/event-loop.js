/** The event loop: script, microtasks, then one task at a time. */
JB.module('pg.jsVisualize.parts.InterpreterEventLoop', (JB) => {
  const { Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterLoops = JB.require('pg.jsVisualize.parts.InterpreterLoops');

  class InterpreterEventLoop extends InterpreterLoops {
    /* =====================================================================
     * Program + event loop
     * =================================================================== */
    *main(ast) {
      const first = ast.body.find((s) => s.type !== 'FunctionDecl' && s.type !== 'Empty');
      const frame = this.pushFrame({ name: '(global)', tag: 'script', env: this.global, line: first ? first.line : 1 });
      const hoisted = this.hoistFunctionScope(ast.body, this.global).concat(this.hoistBlock(ast.body, this.global).filter((n) => n.kind === 'function').map((n) => n.name));
      this.snap('start', { hoisted: hoisted.join(', ') }, first ? first.line : null);
      try {
        yield* this.execStatements(ast.body, this.global, true);
      } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.uncaught(e);
      }
      this.stack = [];
      void frame;
      this.phase = 'idle';
      this.snap('script-end', { micro: this.micro.length, macro: this.macro.length, timers: this.webapis.length }, null);
      yield* this.eventLoop();
    }

    *eventLoop() {
      for (;;) {
        yield* this.drainMicrotasks();
        this.reportRejections();
        if (this.macro.length) {
          const job = this.macro.shift();
          this.phase = 'macro';
          this.stats.macro++;
          this.snap('pick-macro', { label: job.label, left: this.macro.length }, job.line);
          yield* this.runJob(job);
          continue;
        }
        if (this.webapis.length) {
          const due = Math.min.apply(null, this.webapis.map((t) => t.due));
          let advanced = due > this.now ? due - this.now : 0;
          this.now = Math.max(this.now, due);
          const ready = this.webapis.filter((t) => t.due <= this.now).sort((a, b) => a.due - b.due || a.order - b.order);
          this.phase = 'timer';
          ready.forEach((t) => {
            this.webapis.splice(this.webapis.indexOf(t), 1);
            this.macro.push(this.timerJob(t));
            this.snap('timer-fire', { label: t.label, delay: t.delay, now: this.now, advanced, id: t.id, interval: t.interval }, t.line);
            advanced = 0;
          });
          continue;
        }
        this.phase = 'done';
        this.snap('done', { logs: this.logs.length, micro: this.stats.micro, macro: this.stats.macro }, null);
        return;
      }
    }

    *drainMicrotasks() {
      while (this.micro.length) {
        const job = this.micro.shift();
        this.phase = 'micro';
        this.stats.micro++;
        this.snap('pick-micro', { label: job.label, left: this.micro.length }, job.line);
        yield* this.runJob(job);
      }
    }

    *runJob(job) {
      try { yield* job.run(); } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        this.uncaught(e);
      }
      this.stack = [];
    }

    uncaught(e) {
      const text = 'Uncaught ' + this.errText(e.value);
      this.log('error', text, e.line);
      this.stack = [];
      this.snap('uncaught', { error: this.errText(e.value) }, e.line || null);
    }

    reportRejections() {
      const list = this.rejections.splice(0);
      list.forEach((p) => {
        if (p.handled) return;
        p.handled = true;
        this.log('error', 'Uncaught (in promise) ' + this.errText(p.value), null);
        this.snap('unhandled', { error: this.errText(p.value), id: p.id }, null);
      });
    }
  }

  return InterpreterEventLoop;
});
