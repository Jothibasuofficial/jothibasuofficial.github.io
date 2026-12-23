/**
 * StackView: renders call frames (newest on top) and their slots, keyed so a
 * step only animates what changed: frames push in / pop out, new slots rise in
 * with a stagger, changed values pop. Reference slots expose a "port" that the
 * ArrowLayer draws pointers from.
 * Emits: 'hover' ({ ref } | null).
 */
JB.module('pg.stackVsHeap.StackView', (JB) => {
  const { replay, prefersReducedMotion } = JB.require('dom');
  const StackViewSlots = JB.require('pg.stackVsHeap.parts.StackViewSlots');

  class StackView extends StackViewSlots {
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
