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
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.HeapView', function (JB) {
    const Component = JB.require('core.Component');
    const { h, replay, prefersReducedMotion } = JB.require('dom');
    const { clampPos } = JB.require('pg.stackVsHeap.layout');

    const valSig = (v) => (v.kind === 'ref' ? 'r' + v.ref : v.type + ':' + v.display);
    const ICON = { array: 'fa-list-ol', function: 'fa-code', class: 'fa-shapes', map: 'fa-table-list', set: 'fa-circle-nodes', date: 'fa-clock', object: 'fa-cube' };

    class HeapView extends Component {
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

      create(n) {
        return h('div', { class: 'svh-obj k-' + n.kind, dataset: { id: n.id }, tabindex: '0', role: 'button' },
          h('div', { class: 'svh-obj-head' },
            h('i', { class: 'fa-solid ' + (ICON[n.kind] || ICON.object), 'aria-hidden': 'true' }),
            h('b', { class: 'svh-obj-label' }),
            h('span', { class: 'svh-obj-id jb-mono' }, '#' + n.id)),
          h('div', { class: 'svh-obj-addr jb-mono' }),
          h('ul', { class: 'svh-fields', role: 'list' }),
          h('div', { class: 'svh-obj-foot' }));
      }

      update(card, n) {
        const fields = n.fields.slice(0, this.opts.cardFields);
        const hidden = n.fields.length - fields.length + (n.more || 0);
        const sigNow = n.label + '|' + n.state + '|' + fields.map((f) => f.key + '=' + valSig(f.value)).join(',') + '|' + hidden;
        if (card._sig === sigNow) return;
        const prevVals = card._vals || new Map();
        card._sig = sigNow;
        card.classList.toggle('is-garbage', n.state === 'garbage');
        card.querySelector('.svh-obj-label').textContent = n.label;
        card.querySelector('.svh-obj-addr').textContent = n.state === 'garbage' ? 'unreachable · ' + n.address : n.address;
        card.querySelector('.svh-obj-foot').textContent = '≈ ' + n.size + ' B' + (hidden ? ' · +' + hidden + ' more' : '');
        card.setAttribute('aria-label', 'Heap object #' + n.id + ', ' + n.label + ' at ' + n.address + (n.state === 'garbage' ? ', unreachable' : '') + '. Press Enter to inspect, Shift+Arrows to move.');
        const ul = card.querySelector('.svh-fields');
        ul.textContent = '';
        const vals = new Map();
        fields.forEach((f) => {
          const v = f.value;
          const li = h('li', { class: v.kind === 'ref' ? 'is-ref' : '', dataset: { key: f.key } },
            h('span', { class: 'k jb-mono' }, n.kind === 'array' || n.kind === 'set' ? '[' + f.key + ']' : f.key),
            h('span', { class: 'v jb-mono ' + (v.kind === 'ref' ? 't-ref' : 't-' + v.type) }, v.kind === 'ref' ? '#' + v.ref : v.display),
            v.kind === 'ref' ? h('i', { class: 'svh-port', 'aria-hidden': 'true' }) : null);
          ul.appendChild(li);
          const s = valSig(v);
          vals.set(f.key, s);
          if (prevVals.size && prevVals.get(f.key) !== s) { li.classList.add('svh-changed'); replay(li.querySelector('.v'), 'jb-anim-pop'); }
        });
        if (!fields.length) ul.appendChild(h('li', { class: 'is-none' }, h('span', { class: 'k' }, n.kind === 'function' || n.kind === 'class' ? 'code + scope' : 'no fields')));
        card._vals = vals;
        if (prevVals.size && n.state === 'garbage' && !card._wasGarbage) replay(card, 'svh-orphan');
        card._wasGarbage = n.state === 'garbage';
      }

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

      card(id) { const c = this.cards.get(id); return c && !c.classList.contains('svh-collect') ? c : null; }
      fieldPort(id, key) { const c = this.card(id); return c && c.querySelector('li[data-key="' + CSS.escape(key) + '"] .svh-port'); }

      select(id) {
        this.selected = id;
        this.cards.forEach((c, cid) => c.classList.toggle('is-selected', cid === id));
      }

      highlight(ids) { this.cards.forEach((c, id) => c.classList.toggle('is-hl', !!ids && ids.has(id))); }

      tidy() { const n = this.pinned.size; this.pinned.clear(); return n; }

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

      clear() { this.cards.forEach((c) => c.remove()); this.cards.clear(); this.pos.clear(); this.pinned.clear(); this.empty.hidden = false; this.el.style.height = ''; }
    }
    return HeapView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
