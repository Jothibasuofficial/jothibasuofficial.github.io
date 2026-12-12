/**
 * KeyedList: renders an array of items into a container, keyed by id, so items
 * that persist between steps keep their DOM node. New items enter (staggered),
 * removed items leave (animated, then detached), changed items flash.
 * Every panel (stack frames, queues, variables, heap, console) uses this, which
 * is what makes stepping forward AND backward animate consistently.
 *
 *   const list = new KeyedList(ul, { key: (d) => d.id, render: (d) => li, update: (li, d) => …, patch: (li, d, i) => … }).mount();
 *   list.set(items);
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.KeyedList', function (JB) {
    const Component = JB.require('core.Component');

    class KeyedList extends Component {
      static defaults = {
        key: (d) => d.id,
        sig: (d) => JSON.stringify(d),
        render: null,          // (d, i) => Element
        update: null,          // (el, d, i, prev) => void   when sig changed
        patch: null,           // (el, d, i) => void         every set()
        empty: null,           // () => Element shown when there are no items
        onRemove: null,        // (el) => void               after the leave animation
        stagger: 45, leaveMs: 300, enterMs: 700,
      };

      init() {
        this.map = new Map();
        this.emptyEl = null;
        if (this.opts.empty) { this.emptyEl = this.opts.empty(); this.emptyEl.classList.add('jsv-empty-slot'); this.el.appendChild(this.emptyEl); }
      }

      live(node) {
        while (node && (node.dataset.leaving || node === this.emptyEl)) node = node.nextElementSibling;
        return node;
      }

      set(items) {
        const o = this.opts;
        const reduced = JB.dom.prefersReducedMotion();
        const keys = new Set(items.map(o.key));
        this.map.forEach((rec, k) => { if (!keys.has(k)) { this.map.delete(k); this.leave(rec.el, reduced); } });
        let entering = 0, prev = null;
        items.forEach((d, i) => {
          const k = o.key(d);
          const sig = o.sig(d);
          let rec = this.map.get(k);
          if (!rec) {
            const el = o.render(d, i);
            el.dataset.key = k;
            if (!reduced) {
              el.classList.add('is-entering');
              const delay = entering++ * o.stagger;
              el.style.setProperty('--d', delay + 'ms');
              this.later(() => el.classList.remove('is-entering'), o.enterMs + delay);
            }
            rec = { el, sig, data: d };
            this.map.set(k, rec);
          } else if (rec.sig !== sig) {
            const before = rec.data;
            rec.sig = sig; rec.data = d;
            if (o.update) o.update(rec.el, d, i, before);
            if (!reduced) JB.dom.replay(rec.el, 'is-changed');
          } else rec.data = d;
          if (o.patch) o.patch(rec.el, d, i);
          const want = prev ? this.live(prev.nextElementSibling) : this.live(this.el.firstElementChild);
          if (want !== rec.el) this.el.insertBefore(rec.el, want || null);
          prev = rec.el;
        });
        if (this.emptyEl) this.emptyEl.hidden = items.length > 0;
        return this;
      }

      leave(el, reduced) {
        el.classList.remove('is-entering', 'is-changed');
        el.dataset.leaving = '1';
        el.setAttribute('aria-hidden', 'true');
        const done = () => { el.remove(); if (this.opts.onRemove) this.opts.onRemove(el); };
        if (reduced) { done(); return; }
        el.style.setProperty('--h', el.offsetHeight + 'px');
        el.classList.add('is-leaving');
        this.later(done, this.opts.leaveMs);
      }

      clear() { return this.set([]); }
      get size() { return this.map.size; }
      elementFor(key) { const r = this.map.get(key); return r ? r.el : null; }
    }
    return KeyedList;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
