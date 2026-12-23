/** Virtual timers. */
JB.module('pg.jsVisualize.parts.InterpreterTimers', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, toNum } = V;
  const InterpreterThenables = JB.require('pg.jsVisualize.parts.InterpreterThenables');

  class InterpreterTimers extends InterpreterThenables {
    /* =====================================================================
     * Timers
     * =================================================================== */
    addTimer(fn, delay, args, node, interval, id) {
      const d = Math.max(0, Math.floor(toNum(delay)) || 0);
      const t = { id: id || ++this.seq.timer, order: ++this.seq.timerOrder, fn, args, delay: d, start: this.now, due: this.now + d, line: node ? node.line : this.line, interval, label: (fn instanceof Closure && fn.name ? fn.name + '()' : (interval ? 'setInterval' : 'setTimeout') + ' callback'), cleared: false };
      this.webapis.push(t);
      return t;
    }

    timerJob(t) {
      return {
        id: ++this.seq.job, kind: 'timer', label: t.label, line: t.line, timerId: t.id,
        run: function* () {
          if (t.cleared) return;
          if (t.interval) this.addTimer(t.fn, t.delay, t.args, { line: t.line }, true, t.id);
          yield* this.callValue(t.fn, undefined, t.args, null, { tag: 'task', frameName: t.label });
        }.bind(this),
      };
    }

    clearTimer(id) {
      let found = false;
      this.webapis = this.webapis.filter((t) => { if (t.id === id) { t.cleared = true; found = true; return false; } return true; });
      this.macro = this.macro.filter((j) => { if (j.timerId === id) { found = true; return false; } return true; });
      return found;
    }
  }

  return InterpreterTimers;
});
