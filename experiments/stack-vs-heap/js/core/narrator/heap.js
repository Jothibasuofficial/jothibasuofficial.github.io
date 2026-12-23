/** What changed on the heap. */
JB.module('pg.stackVsHeap.parts.NarratorHeap', (JB) => {
  const Timeline = JB.require('pg.stackVsHeap.Timeline');
  const { list, same, B, tag } = JB.require('pg.stackVsHeap.parts.NarratorKit');
  const StepStoryStack = JB.require('pg.stackVsHeap.parts.NarratorStack');

  const val = (v) => (v.kind === 'ref' ? '#' + v.ref : v.display);

  class StepStoryHeap extends StepStoryStack {
    heapChanges() {
      // Heap objects: new, mutated, unreachable, reclaimed.
      this.cur.live.forEach((n) => {
        const p = this.prevNodes.get(n.id);
        if (!p) {
          const from = Timeline.referrers(this.cur, n.id);
          this.alloc(n.id, from.length ? 'referenced from ' + list(from) : '');
          return;
        }
        if (p.state !== 'live') return;
        const was = new Map(p.fields.map((f) => [f.key, f.value]));
        const changes = [];
        n.fields.forEach((f) => {
          const o = was.get(f.key);
          const key = n.kind === 'array' ? '[' + f.key + ']' : f.key;
          if (!o) changes.push('added `' + key + '` = ' + val(f.value));
          else if (!same(o, f.value)) changes.push('`' + key + '` ' + val(o) + ' → ' + val(f.value));
          was.delete(f.key);
        });
        was.forEach((o, k) => changes.push('removed `' + k + '`'));
        if (n.label !== p.label && n.kind === 'array') changes.push('length ' + p.label.replace(/\D/g, '') + ' → ' + n.label.replace(/\D/g, ''));
        if (!changes.length) return;
        const refs = Timeline.referrers(this.cur, n.id);
        this.push('mutate', tag(n) + ' mutated in place: ' + changes.slice(0, 4).join(', ') + (changes.length > 4 ? ' …' : '') + '.' + (refs.length > 1 ? ' Every reference sees it: ' + list(refs) + '.' : ''));
      });
    }

    garbage() {
      this.cur.garbage.forEach((n) => {
        const p = this.prevNodes.get(n.id);
        if (p && p.state === 'garbage') return;
        const inbound = Timeline.referrers(this.cur, n.id);
        this.push('unreachable', '#' + n.id + ' is unreachable: no stack slot leads to it' + (inbound.length ? ' (only ' + list(inbound) + ', itself garbage, points at it)' : '') + '. It is eligible for garbage collection.');
      });
      const reclaimed = this.prev ? this.prev.nodes.filter((n) => !this.curNodes.has(n.id) && n.state === 'garbage') : [];
      if (reclaimed.length) this.push('collect', 'GC reclaimed ' + reclaimed.map((n) => '#' + n.id).join(', ') + ' (' + B(reclaimed.reduce((s, n) => s + n.size, 0)) + ').');
    }
  }

  return StepStoryHeap;
});
