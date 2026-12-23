/**
 * Narrator: turns the difference between two timeline views into plain-English
 * memory analysis. Pure: (previous view, current view) -> { headline, tone, events }.
 * Text uses `backticks` for code; the UI renders them as <code>.
 *
 * Event types: start call return pop alloc copy-value copy-ref assign drop
 *              repoint mutate unreachable collect compare info error limit
 */
JB.module('pg.stackVsHeap.narrator', (JB) => {
  const { list, B } = JB.require('pg.stackVsHeap.parts.NarratorKit');
  const StepStoryHeap = JB.require('pg.stackVsHeap.parts.NarratorHeap');

  function nodeMap(v) { const m = new Map(); if (v) v.nodes.forEach((n) => m.set(n.id, n)); return m; }

  function describe(prev, cur) { return new StepStory(prev, cur).run(); }

  /** Turns the difference between two views into sentences. */
  class StepStory extends StepStoryHeap {
    run() {
      this.step = this.cur.step;
      this.events = [];
      this.prevNodes = nodeMap(this.prev);
      this.curNodes = nodeMap(this.cur);
      this.narratedAlloc = new Set();
      this.top = this.cur.frames[this.cur.frames.length - 1];
      let headline, tone = 'info';

      if (this.step.kind === 'start') {
        headline = 'Program start: the global frame is pushed onto the stack';
        const fns = this.cur.frames[0] ? this.cur.frames[0].slots.filter((s) => s.value.kind === 'ref') : [];
        if (fns.length) this.push('info', 'Function declarations are hoisted: ' + list(fns.map((s) => s.name)) + (fns.length > 1 ? ' already point to function objects' : ' already points to a function object') + ' on the heap.');
        this.push('info', '`let` and `const` bindings get no slot until their line runs (the temporal dead zone).');
        return { headline, tone, events: this.events };
      }
      if (this.step.kind === 'error') {
        headline = this.step.error.name + ': ' + this.step.error.message;
        this.push('error', 'Execution stopped' + (this.step.line ? ' on line ' + this.step.line : '') + '. Memory is shown as it was when the error was thrown.');
        return { headline, tone: 'error', events: this.events };
      }
      if (this.step.kind === 'call') {
        headline = 'Call `' + this.top.label + '`: a new frame is pushed';
        this.top.slots.forEach((s) => {
          if (s.value.kind === 'ref') this.push('copy-ref', 'Parameter `' + s.name + '` receives a copy of the reference to #' + s.value.ref + '. The object itself is not copied.');
          else this.push('copy-value', 'Parameter `' + s.name + '` gets its own slot holding ' + s.value.display + ' (a copy of the argument).');
        });
        if (!this.top.slots.length) this.push('info', 'The frame starts empty; locals appear as their lines run.');
      } else if (this.step.kind === 'return') {
        const rv = this.step.returnValue;
        headline = '`' + this.top.name + '` returns ' + (rv.kind === 'ref' ? 'a reference to #' + rv.ref : rv.display);
        this.push('pop', 'Its frame (' + (this.top.slots.length ? list(this.top.slots.map((s) => s.name)) : 'no locals') + ') is about to be popped.' + (rv.kind === 'ref' ? ' The returned reference keeps #' + rv.ref + ' alive.' : ''));
      } else {
        headline = 'Line ' + this.step.line + ': `' + this.step.snippet + '`';
      }
      this.poppedFrames();
      this.changedSlots();
      this.comparison();
      this.heapChanges();
      this.garbage();

      if (this.cur.index === this.cur.size - 1 && this.cur.garbage.length) this.push('info', 'This is the last step. Run the garbage collector (G) to watch it reclaim the unreachable blocks.');
      if (!this.events.length) this.push('info', this.step.kind === 'stmt' ? 'No memory changed: this statement only read values.' : 'No memory changed.');
      if (this.events.some((e) => e.type === 'unreachable')) tone = 'warn';
      return { headline, tone, events: this.events };
    }
  }

  /** Narrative for a manual GC sweep. */
  function sweep(objects) {
    const bytes = objects.reduce((s, n) => s + n.size, 0);
    return { headline: 'Garbage collector ran: mark, then sweep', tone: 'success', events: [
      { type: 'info', text: 'Mark: starting from the roots (every stack slot), follow each reference and mark what is reachable.' },
      { type: 'collect', text: 'Sweep: reclaimed ' + objects.map((n) => '#' + n.id).join(', ') + ' (' + B(bytes) + ') because nothing reachable points at them.' },
    ] };
  }

  return { describe, sweep };
});
