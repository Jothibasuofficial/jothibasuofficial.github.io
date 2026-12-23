/** What changed on the stack. */
JB.module('pg.stackVsHeap.parts.NarratorStack', (JB) => {
  const Timeline = JB.require('pg.stackVsHeap.Timeline');
  const { list, same, B, tag } = JB.require('pg.stackVsHeap.parts.NarratorKit');

  const escRe = (s) => s.replace(/[$]/g, '\\$');

  class StepStoryStack {
    constructor(prev, cur) { this.prev = prev; this.cur = cur; }

    poppedFrames() {
      // Frames popped since the previous step.
      const curFids = new Set(this.cur.frames.map((f) => f.fid));
      if (this.prev) this.prev.frames.forEach((f) => {
        if (curFids.has(f.fid)) return;
        this.push('pop', 'Frame `' + f.label + '` popped: ' + (f.slots.length ? list(f.slots.map((s) => s.name)) + ' vanish' : 'it is released') + ' instantly. Stack memory needs no garbage collector.');
      });
    }

    changedSlots() {
      // Slot changes in frames that existed before (a newly called frame was narrated above).
      const prevFrames = new Map((this.prev ? this.prev.frames : []).map((f) => [f.fid, f]));
      this.cur.frames.forEach((f) => {
        const pf = prevFrames.get(f.fid);
        if (!pf) return;
        const before = new Map(pf.slots.map((s) => [s.name, s.value]));
        f.slots.forEach((s) => {
          const old = before.get(s.name);
          const v = s.value;
          if (old && same(old, v)) return;
          if (!old) {
            if (v.kind === 'prim') {
              const m = this.step.snippet.match(new RegExp('\\b' + escRe(s.name) + '\\s*=\\s*([A-Za-z_$][\\w$]*)\\s*;?\\s*$'));
              const src = m && f.slots.find((o) => o.name === m[1] && o.name !== s.name);
              this.push('copy-value', src
                ? '`' + s.name + ' = ' + src.name + '` copies the value ' + v.display + ' into a new, independent slot.'
                : '`' + s.name + '` gets a stack slot holding ' + v.display + ' (' + v.type + ', stored by value).');
            } else if (!this.alloc(v.ref, '`' + s.name + '` stores its address')) {
              const others = Timeline.referrers(this.cur, v.ref).filter((r) => r !== s.name);
              this.push('copy-ref', '`' + s.name + '` copies a reference: it now points at #' + v.ref + (others.length ? ', the same object as ' + list(others) : '') + '. No new object was created.');
            }
            return;
          }
          if (v.kind === 'prim' && old.kind === 'prim') this.push('assign', '`' + s.name + '` changed ' + old.display + ' → ' + v.display + '. Other slots keep their own copies.');
          else if (v.kind === 'prim') this.push('drop', '`' + s.name + '` = ' + v.display + ': the reference to #' + old.ref + ' is dropped. The object itself is untouched.');
          else if (!this.alloc(v.ref, '`' + s.name + '` now stores its address')) this.push('repoint', '`' + s.name + '` now points at #' + v.ref + (old.kind === 'ref' ? ' instead of #' + old.ref : '') + '.');
        });
      });
    }

    comparison() {
      // Reference comparisons such as `a === b`.
      const cmp = this.step.snippet.match(/([A-Za-z_$][\w$]*)\s*(===|!==|==|!=)\s*([A-Za-z_$][\w$]*)/);
      if (cmp && this.top) {
        const find = (n) => { for (let k = this.cur.frames.length - 1; k >= 0; k--) { const s = this.cur.frames[k].slots.find((x) => x.name === n); if (s) return s; } return null; };
        const a = find(cmp[1]), b = find(cmp[3]);
        if (a && b && a.value.kind === 'ref' && b.value.kind === 'ref') {
          const na = this.curNodes.get(a.value.ref), nb = this.curNodes.get(b.value.ref);
          const eq = a.value.ref === b.value.ref;
          this.push('compare', '`' + cmp[0] + '` compares addresses, not contents: ' + (na ? na.address : '#' + a.value.ref) + ' vs ' + (nb ? nb.address : '#' + b.value.ref) + ' → ' + ((cmp[2][0] === '!') ? !eq : eq) + '.');
        }
      }
    }

    push(type, text) { return this.events.push({ type, text }); }

    alloc(id, via) {
      const n = this.curNodes.get(id);
      if (!n || this.prevNodes.has(id) || this.narratedAlloc.has(id)) return false;
      this.narratedAlloc.add(id);
      this.push('alloc', 'Allocated ' + tag(n) + ' (' + B(n.size) + ') on the heap at `' + n.address + '`' + (via ? '; ' + via : '') + '.');
      return true;
    }
  }

  return StepStoryStack;
});
