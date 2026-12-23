/** Placing and moving cards. */
JB.module('pg.stackVsHeap.parts.HeapViewDrag', (JB) => {
  const { replay, prefersReducedMotion } = JB.require('dom');
  const { clampPos } = JB.require('pg.stackVsHeap.layout');
  const HeapViewCards = JB.require('pg.stackVsHeap.parts.HeapViewCards');

  class HeapViewDrag extends HeapViewCards {
    /** Move cards to `layout.pos` (pinned cards stay where the user left them). */
    place(layout) {
      this.bounds = { width: this.el.clientWidth, height: layout.height };
      let maxY = layout.height;
      this.cards.forEach((card, id) => {
        const p = this.pinned.get(id) || layout.pos[id];
        if (!p) return;
        this.pos.set(id, p);
        card.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
        maxY = Math.max(maxY, p.y + card.offsetHeight + 16);
        if (card.classList.contains('is-new')) {
          void card.offsetWidth; // commit the position while transitions are off, so new cards appear in place
          card.classList.remove('is-new');
          if (!prefersReducedMotion()) replay(card, 'svh-alloc');
        }
      });
      this.el.style.height = maxY + 'px';
    }

    collect(card) {
      if (prefersReducedMotion()) { card.remove(); return; }
      card.classList.add('svh-collect');
      card.style.pointerEvents = 'none';
      this.later(() => card.remove(), 520);
    }

    setPos(id, p) {
      const card = this.cards.get(id);
      if (!card) return;
      const q = clampPos(p, { width: card.offsetWidth, height: card.offsetHeight }, { width: this.el.clientWidth, height: this.el.clientHeight });
      this.pinned.set(id, q);
      this.pos.set(id, q);
      card.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
      const need = q.y + card.offsetHeight + 16;
      if (need > this.el.clientHeight) this.el.style.height = need + 'px';
      this.emit('move', id);
    }

    onDown(e, card) {
      if (e.button !== 0) return;
      const id = +card.dataset.id;
      const start = this.pos.get(id) || { x: 0, y: 0 };
      const sx = e.clientX, sy = e.clientY;
      let moved = false;
      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        if (!moved) { moved = true; this.drag = id; card.classList.add('is-dragging'); try { card.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
        ev.preventDefault();
        this.setPos(id, { x: start.x + dx, y: start.y + dy });
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        card.classList.remove('is-dragging');
        this.drag = null;
        if (!moved) this.emit('select', id);
        else this.emit('dragend', id);
      };
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    }

    onKey(e, card) {
      const id = +card.dataset.id;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.emit('select', id); return; }
      const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
      if (d && e.shiftKey) {
        e.preventDefault(); e.stopPropagation();
        const p = this.pos.get(id) || { x: 0, y: 0 };
        this.setPos(id, { x: p.x + d[0], y: p.y + d[1] });
        this.emit('dragend', id);
      }
    }
  }

  return HeapViewDrag;
});
