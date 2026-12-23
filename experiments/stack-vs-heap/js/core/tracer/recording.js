/** One run, recorded. */
JB.module('pg.stackVsHeap.parts.TracerRecording', (JB) => {
  const { formatValue } = JB.require('pg.stackVsHeap.parts.TracerFormat');
  const RecordingSnapshot = JB.require('pg.stackVsHeap.parts.RecordingSnapshot');

  const HALT = { svhHalt: true, toString: () => 'Step limit reached' };

  function record(tracer, prog) { return new Recording(tracer, prog).run(); }

  /** One run of an instrumented program: a snapshot of stack and heap after every statement. */
  class Recording extends RecordingSnapshot {
    run() {
      this.o = this.tracer.opts;
      const chunks = this.prog.chunks;
      this.steps = [];
      this.frames = [];
      this.logs = [];
      this.ids = new Map();
      this.alloc = new Map();
      this.nextId = 0;
      this.heapCursor = this.o.heapBase;
      let fid = 0, cur = 0;
      this.halted = false;
      this.truncated = false;

      const rt = {
        enter: (id, snap) => {
          const c = chunks[id];
          this.frames.push({ fid: ++fid, name: c.name, label: c.label, line: c.line, snap, declared: new Set([].concat(c.params || [], c.hoisted || [])) });
          this.step(id === 0 ? 'start' : 'call', c);
        },
        leave: () => { this.frames.pop(); },
        at: (id) => { cur = id; },
        t: (id) => {
          const c = chunks[id];
          const f = this.frames[this.frames.length - 1];
          if (f) (c.declares || []).forEach((n) => f.declared.add(n));
          this.step('stmt', c);
        },
        ret: (id, value) => { this.step('return', chunks[id], { returnValue: value }); return value; },
      };
      const fakeConsole = { log: this.log('log'), info: this.log('info'), warn: this.log('warn'), error: this.log('error'), debug: this.log('log'), table: this.log('log'), dir: this.log('log') };

      let error = null;
      try { this.prog.fn(rt, fakeConsole); } catch (e) {
        if (e !== HALT) {
          const c = chunks[cur] || null;
          error = { phase: 'runtime', name: (e && e.name) || 'Error', message: (e && e.message) || String(e), line: c && c.line ? c.line : null };
          this.halted = false;
          if (this.steps.length < this.o.maxSteps + 1) this.steps.push(this.snapshot('error', c && c.line ? c : null, { error }));
        }
      }
      this.frames.length = 0;
      return { ok: !error, steps: this.steps, error, truncated: this.truncated, console: this.logs, mode: this.prog.mode, chunks, objectCount: this.nextId };
    }

    step(kind, chunk, extra) {
      if (this.halted) throw HALT;
      if (this.steps.length >= this.o.maxSteps) { this.halted = this.truncated = true; throw HALT; }
      this.steps.push(this.snapshot(kind, chunk, extra));
    }

    log(level) { return (...args) => { this.logs.push({ level, text: args.map((a) => formatValue(a)).join(' '), step: this.steps.length }); }; }
  }

  return { record };
});
