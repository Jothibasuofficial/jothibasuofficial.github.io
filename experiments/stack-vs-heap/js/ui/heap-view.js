/**
 * HeapView: one card per heap block, absolutely positioned on a canvas.
 * Two-phase render so layout stays pure: sync(nodes) creates/updates cards and
 * returns their measured heights, then place(positions) moves them (CSS
 * transitions animate the moves). Allocation pops in, unreachable blocks turn
 * dashed, reclaimed blocks dissolve.
 * Cards can be dragged (pointer) or nudged with Shift+Arrow keys; positions are
 * pinned until tidy() is called.
 * Emits: 'hover' (id | null), 'select' (id), 'move' (id) while dragging.
 */
JB.module('pg.stackVsHeap.HeapView', (JB) => {
  const { h } = JB.require('dom');
  const HeapViewDrag = JB.require('pg.stackVsHeap.parts.HeapViewDrag');

  class HeapView extends HeapViewDrag {
    static defaults = { cardFields: 6 };

    init() {
      this.cards = new Map();
      this.pinned = new Map();
      this.pos = new Map();
      this.selected = null;
      this.empty = h('div', { class: 'jb-empty svh-heap-empty' }, h('i', { class: 'fa-solid fa-box-open', 'aria-hidden': 'true' }), h('span', null, 'Heap is empty: no objects allocated yet.'));
      this.el.appendChild(this.empty);
      this.listen(this.el, 'pointerdown', '.svh-obj', (e, card) => this.onDown(e, card));
      this.listen(this.el, 'pointerover', '.svh-obj', (e, card) => { if (!this.drag) this.emit('hover', +card.dataset.id); });
      this.listen(this.el, 'pointerout', '.svh-obj', (e, card) => { if (!card.contains(e.relatedTarget) && !this.drag) this.emit('hover', null); });
      this.listen(this.el, 'focusin', '.svh-obj', (e, card) => this.emit('hover', +card.dataset.id));
      this.listen(this.el, 'focusout', '.svh-obj', () => this.emit('hover', null));
      this.listen(this.el, 'keydown', '.svh-obj', (e, card) => this.onKey(e, card));
    }

    /** Create / update cards for `nodes`; returns { id: height } for the layout. */
    sync(nodes) {
      const want = new Set(nodes.map((n) => n.id));
      this.cards.forEach((card, id) => { if (!want.has(id)) { this.cards.delete(id); this.pos.delete(id); this.pinned.delete(id); this.collect(card); } });
      const heights = {};
      nodes.forEach((n, i) => {
        let card = this.cards.get(n.id);
        if (!card) {
          card = this.create(n);
          this.cards.set(n.id, card);
          this.el.appendChild(card);
          card.classList.add('is-new');
          card.style.setProperty('--d', Math.min(i * 40, 240) + 'ms');
        }
        this.update(card, n);
        heights[n.id] = card.offsetHeight;
      });
      this.empty.hidden = nodes.length > 0;
      return heights;
    }

    select(id) {
      this.selected = id;
      this.cards.forEach((c, cid) => c.classList.toggle('is-selected', cid === id));
    }

    highlight(ids) { this.cards.forEach((c, id) => c.classList.toggle('is-hl', !!ids && ids.has(id))); }

    tidy() { const n = this.pinned.size; this.pinned.clear(); return n; }

    clear() { this.cards.forEach((c) => c.remove()); this.cards.clear(); this.pos.clear(); this.pinned.clear(); this.empty.hidden = false; this.el.style.height = ''; }
  }
  return HeapView;
});
