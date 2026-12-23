/** Steps: one snapshot per thing worth showing. */
JB.module('pg.jsVisualize.parts.InterpreterSteps', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const V = JB.require('pg.jsVisualize.values');
  const { isObject, isError, makeError, kindOf, toStr, inspect, short, fnLabel } = V;
  const { StepLimit, clip, Thrown } = JB.require('pg.jsVisualize.parts.InterpreterKit');

  class InterpreterSteps extends Emitter {
    errText(v) { return isError(v) ? toStr(v) : inspect(v); }

    /* =====================================================================
     * Snapshots
     * =================================================================== */
    snap(type, params, line, force) {
      if (!force && this.steps.length >= this.opts.maxSteps) throw new StepLimit();
      const top = this.stack[this.stack.length - 1];
      const mem = this.captureMemory();
      const step = {
        i: this.steps.length, type, params: params || {},
        line: line === undefined ? (top ? top.line : null) : line,
        phase: this.phase, now: this.now,
        stack: this.stack.map((f) => ({ id: 'f' + f.id, name: f.name, tag: f.tag, line: f.line })),
        scopes: mem.scopes, heap: mem.heap,
        webapis: this.webapis.map((t) => ({ id: 't' + t.id + '.' + t.order, timerId: t.id, label: t.label, delay: t.delay, start: t.start, due: t.due, line: t.line, interval: t.interval })),
        micro: this.micro.map((j) => ({ id: 'j' + j.id, label: j.label, kind: j.kind, line: j.line })),
        macro: this.macro.map((j) => ({ id: 'j' + j.id, label: j.label, kind: j.kind, line: j.line })),
        logs: this.logs.slice(),
        stats: { micro: this.stats.micro, macro: this.stats.macro, depth: this.stack.length, calls: this.stats.calls },
      };
      this.steps.push(step);
      this.emit('step', step);
      return step;
    }

    idOf(o) {
      let id = this.ids.get(o);
      if (!id) { id = ++this.seq.heap; this.ids.set(o, id); }
      return id;
    }
    alloc(o) { this.idOf(o); return o; }

    view(v) {
      const kind = kindOf(v);
      if (isObject(v)) return { type: kind, text: kind === 'function' ? fnLabel(v) : short(v), ref: this.idOf(v) };
      return { type: kind, text: inspect(v), ref: null };
    }
    get top() { return this.stack[this.stack.length - 1]; }
    get line() { const t = this.top; return t ? t.line : null; }
    log(level, text, line) { this.logs.push({ id: 'l' + (++this.seq.log), level, text, line: line || null }); }
    text(node, n) { return node ? clip(this.src.slice(node.start, node.end), n) : ''; }

    thrown(name, msg, node) { return new Thrown(this.alloc(makeError(name, msg)), node ? node.line : this.line); }
  }

  return InterpreterSteps;
});
