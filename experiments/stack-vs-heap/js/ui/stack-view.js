/**
 * StackView: renders call frames (newest on top) and their slots, keyed so a
 * step only animates what changed: frames push in / pop out, new slots rise in
 * with a stagger, changed values pop. Reference slots expose a "port" that the
 * ArrowLayer draws pointers from.
 * Emits: 'hover' ({ ref } | null).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.StackView', function (JB) {
    const Component = JB.require('core.Component');
    const { h, replay, prefersReducedMotion } = JB.require('dom');

    const sig = (v) => (v.kind === 'ref' ? 'r' + v.ref : v.type + ':' + v.display);

    class StackView extends Component {
      init() {
        this.frames = new Map();
        this.listen(this.el, 'pointerover', '.svh-slot.is-ref, .svh-ret', (e, el) => this.emit('hover', { ref: +el.dataset.ref }));
        this.listen(this.el, 'pointerout', '.svh-slot.is-ref, .svh-ret', () => this.emit('hover', null));
        this.listen(this.el, 'focusin', '.svh-slot.is-ref', (e, el) => this.emit('hover', { ref: +el.dataset.ref }));
        this.listen(this.el, 'focusout', '.svh-slot.is-ref', () => this.emit('hover', null));
      }

      render(view, nodesById) {
        const frames = view ? view.frames : [];
        const keep = new Set(frames.map((f) => f.fid));
        this.frames.forEach((rec, fid) => { if (!keep.has(fid)) { this.frames.delete(fid); this.leave(rec.el); } });
        const ret = view && view.step.returnValue;
        frames.forEach((f, i) => {
          let rec = this.frames.get(f.fid);
          if (!rec) { rec = this.createFrame(f, i); this.frames.set(f.fid, rec); this.el.appendChild(rec.el); if (i > 0 && !prefersReducedMotion()) rec.el.classList.add('svh-push'); }
          rec.el.classList.toggle('is-top', i === frames.length - 1 && frames.length > 1);
          rec.el.querySelector('.svh-frame-meta').textContent = f.size + ' B';
          this.updateSlots(rec, f, nodesById);
          const r = rec.el.querySelector('.svh-ret');
          const isRet = !!ret && i === frames.length - 1;
          r.hidden = !isRet;
          if (isRet) {
            r.classList.toggle('is-ref', ret.kind === 'ref');
            r.dataset.ref = ret.kind === 'ref' ? ret.ref : '';
            r.querySelector('b').textContent = ret.kind === 'ref' ? this.addr(ret.ref, nodesById) : ret.display;
            replay(r, 'jb-anim-pop');
          }
        });
        this.el.classList.toggle('is-empty', !frames.length);
      }

      addr(ref, nodesById) { const n = nodesById && nodesById.get(ref); return n ? '→ ' + n.address : '→ #' + ref; }

      createFrame(f, i) {
        const el = h('section', { class: 'svh-frame' + (i === 0 ? ' is-global' : ''), dataset: { fid: f.fid }, 'aria-label': 'Frame ' + f.label },
          h('header', { class: 'svh-frame-head' },
            h('i', { class: 'fa-solid ' + (i === 0 ? 'fa-globe' : 'fa-layer-group'), 'aria-hidden': 'true' }),
            h('span', { class: 'svh-frame-name' }, i === 0 ? 'global' : f.label),
            h('span', { class: 'svh-frame-meta jb-mono', 'data-tip': 'Frame size: 16 B header + 8 B per slot', 'data-tip-pos': 'up' })),
          h('ol', { class: 'svh-slots', role: 'list' }),
          h('div', { class: 'svh-ret', hidden: true }, h('span', null, 'return'), h('b', { class: 'jb-mono' }), h('i', { class: 'svh-port', 'aria-hidden': 'true' })));
        return { el, slots: new Map() };
      }

      updateSlots(rec, f, nodesById) {
        const list = rec.el.querySelector('.svh-slots');
        let fresh = 0;
        f.slots.forEach((s, k) => {
          let row = rec.slots.get(s.name);
          const v = s.value;
          if (!row) {
            row = h('li', { class: 'svh-slot', dataset: { name: s.name }, tabindex: '-1' },
              h('span', { class: 'svh-slot-id' }, h('b', { class: 'jb-mono' }, s.name), h('small', { class: 'jb-mono' }, s.address)),
              h('span', { class: 'svh-val jb-mono' }),
              h('i', { class: 'svh-port', 'aria-hidden': 'true' }));
            rec.slots.set(s.name, row);
            list.appendChild(row);
            row.style.setProperty('--d', (fresh++ * 45) + 'ms');
            row.classList.add('svh-slot-in');
            row._sig = null;
          }
          if (list.children[k] !== row) list.insertBefore(row, list.children[k] || null);
          const next = sig(v);
          if (row._sig !== next) {
            const changed = row._sig !== null;
            row._sig = next;
            row.className = 'svh-slot ' + (v.kind === 'ref' ? 'is-ref' : 'is-prim') + (row.classList.contains('svh-slot-in') ? ' svh-slot-in' : '');
            row.dataset.ref = v.kind === 'ref' ? v.ref : '';
            row.tabIndex = v.kind === 'ref' ? 0 : -1;
            const val = row.querySelector('.svh-val');
            val.className = 'svh-val jb-mono ' + (v.kind === 'ref' ? 't-ref' : 't-' + v.type);
            val.textContent = v.kind === 'ref' ? this.addr(v.ref, nodesById) : v.display;
            row.setAttribute('aria-label', s.name + ' = ' + (v.kind === 'ref' ? 'reference to object #' + v.ref : v.display));
            row.title = v.kind === 'ref' ? 'Reference: this slot stores the address of heap object #' + v.ref : 'Primitive ' + v.type + ' stored by value';
            if (changed) { replay(val, 'jb-anim-pop'); replay(row, 'svh-flash'); }
          }
        });
        const names = new Set(f.slots.map((s) => s.name));
        rec.slots.forEach((row, name) => { if (!names.has(name)) { rec.slots.delete(name); row.remove(); } });
      }

      leave(el) {
        if (prefersReducedMotion() || typeof el.animate !== 'function') { el.remove(); return; }
        el.classList.add('is-leaving');
        const a = el.animate([{ opacity: 1, transform: 'none', maxHeight: el.offsetHeight + 'px' }, { opacity: 0, transform: 'translateY(-14px) scale(.96)', maxHeight: '0px', marginBottom: '-8px' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
        a.onfinish = () => el.remove();
        this.later(() => el.remove(), 600);
      }

      /** Element a pointer starts from: a slot's port or the return chip's port. */
      port(from) {
        const frame = this.el.querySelector('.svh-frame[data-fid="' + from.fid + '"]:not(.is-leaving)');
        if (!frame) return null;
        if (from.type === 'return') return frame.querySelector('.svh-ret:not([hidden]) .svh-port');
        const row = frame.querySelector('.svh-slot[data-name="' + CSS.escape(from.name) + '"]');
        return row && row.querySelector('.svh-port');
      }

      highlight(ref) {
        this.el.querySelectorAll('.svh-slot.is-hl, .svh-ret.is-hl').forEach((r) => r.classList.remove('is-hl'));
        if (ref == null) return;
        this.el.querySelectorAll('.svh-slot.is-ref[data-ref="' + ref + '"], .svh-ret.is-ref[data-ref="' + ref + '"]').forEach((r) => r.classList.add('is-hl'));
      }

      clear() { this.frames.forEach((rec) => rec.el.remove()); this.frames.clear(); }
    }
    return StackView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
