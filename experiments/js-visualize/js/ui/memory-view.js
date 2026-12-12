/**
 * MemoryView: scopes (Local / Block / Closure / Global, like DevTools) and the
 * heap. Primitives are shown inline; objects, arrays, functions and promises
 * are drawn as heap cards and variables hold a "#id" reference chip.
 * Hovering or focusing a reference lights up the object it points to.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.MemoryView', function (JB) {
    const Component = JB.require('core.Component');
    const KeyedList = JB.require('pg.jsVisualize.KeyedList');
    const { h, qs, replay } = JB.require('dom');

    const SCOPE_KEY = { local: 'scopeLocal', closure: 'scopeClosure', block: 'scopeBlock', global: 'scopeGlobal' };

    class MemoryView extends Component {
      static defaults = { t: (k) => k };

      init() {
        this.scopesEl = qs('[data-scopes]', this.el);
        this.heapEl = qs('[data-heap]', this.el);
        this.heapCount = qs('[data-heap-count]', this.el);
        this.inner = new Map();
        this.scopes = new KeyedList(this.scopesEl, {
          key: (g) => g.id,
          sig: (g) => g.kind + '|' + g.name + '|' + JSON.stringify(g.vars),
          render: (g) => this.scopeEl(g),
          update: (el, g) => this.fillScope(el, g),
          onRemove: (el) => { const l = this.inner.get(el); if (l) { l.destroy(); this.inner.delete(el); } },
          empty: () => h('div', { class: 'jsv-empty' }, h('i', { class: 'fa-solid fa-box-open', 'aria-hidden': 'true' }), h('span', { 'data-empty': 'memEmpty' })),
          stagger: 60,
        }).mount();
        this.heap = new KeyedList(this.heapEl, {
          key: (o) => 'h' + o.id,
          render: (o) => this.objEl(o),
          update: (el, o) => this.fillObj(el, o),
          empty: () => h('div', { class: 'jsv-empty sm' }, h('span', { 'data-empty': 'heapEmpty' })),
        }).mount();
        this.addCleanup(() => { this.scopes.destroy(); this.heap.destroy(); this.inner.forEach((l) => l.destroy()); });

        const link = (e, ref, on) => {
          const card = qs('[data-heap-id="' + ref.dataset.ref + '"]', this.heapEl);
          if (card) card.classList.toggle('is-linked', on);
        };
        this.listen(this.el, 'mouseover', '[data-ref]', (e, ref) => link(e, ref, true));
        this.listen(this.el, 'mouseout', '[data-ref]', (e, ref) => link(e, ref, false));
        this.listen(this.el, 'focusin', '[data-ref]', (e, ref) => link(e, ref, true));
        this.listen(this.el, 'focusout', '[data-ref]', (e, ref) => link(e, ref, false));
        this.listen(this.el, 'click', '[data-ref]', (e, ref) => {
          const card = qs('[data-heap-id="' + ref.dataset.ref + '"]', this.heapEl);
          if (!card) return;
          card.scrollIntoView({ block: 'nearest', behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
          replay(card, 'is-pinged');
        });
        this.relabel();
      }

      /* ---------- scopes ---------- */
      scopeEl(g) {
        const ul = h('ul', { class: 'jsv-vars', role: 'list' });
        const el = h('section', { class: 'jsv-scope' },
          h('header', { class: 'jsv-scope-head' }, h('span', { class: 'jsv-scope-kind' }), h('span', { class: 'jsv-scope-name' })),
          ul);
        const list = new KeyedList(ul, {
          key: (v) => v.name,
          sig: (v) => v.kind + '|' + v.type + '|' + v.text + '|' + v.ref,
          render: (v) => this.varEl(v),
          update: (li, v) => { this.fillVar(li, v); replay(qs('.jsv-val', li), 'jsv-pop'); },
          stagger: 35,
        }).mount();
        this.inner.set(el, list);
        this.fillScope(el, g);
        return el;
      }

      fillScope(el, g) {
        el.dataset.kind = g.kind;
        qs('.jsv-scope-kind', el).textContent = this.opts.t(SCOPE_KEY[g.kind] || 'scopeBlock');
        qs('.jsv-scope-name', el).textContent = g.kind === 'local' || g.kind === 'closure' ? g.name : '';
        this.inner.get(el).set(g.vars);
      }

      varEl(v) {
        const li = h('li', { class: 'jsv-var' }, h('span', { class: 'jsv-var-kind' }), h('b', { class: 'jsv-var-name' }), h('span', { class: 'jsv-val' }));
        this.fillVar(li, v);
        return li;
      }

      fillVar(li, v) {
        li.dataset.type = v.type;
        qs('.jsv-var-kind', li).textContent = v.kind === 'function' ? 'fn' : v.kind;
        qs('.jsv-var-name', li).textContent = v.name;
        const val = qs('.jsv-val', li);
        val.textContent = '';
        if (v.tdz) val.append(h('span', { class: 'jsv-tdz', 'data-tip': 'Temporal dead zone: declared but not initialised yet' }, this.opts.t('uninit')));
        else if (v.ref) val.append(h('button', { type: 'button', class: 'jsv-ref', 'data-ref': v.ref, 'aria-label': 'Reference to heap object #' + v.ref }, '#' + v.ref), h('span', { class: 'jsv-val-text' }, v.text));
        else val.append(h('span', { class: 'jsv-val-text' }, v.text));
      }

      /* ---------- heap ---------- */
      objEl(o) {
        const el = h('article', { class: 'jsv-obj', 'data-heap-id': o.id },
          h('header', { class: 'jsv-obj-head' }, h('span', { class: 'jsv-obj-id' }, '#' + o.id), h('b', { class: 'jsv-obj-label' }), h('span', { class: 'jsv-obj-kind' })),
          h('div', { class: 'jsv-obj-entries' }));
        this.fillObj(el, o);
        return el;
      }

      fillObj(el, o) {
        el.dataset.kind = o.kind;
        qs('.jsv-obj-label', el).textContent = o.label;
        qs('.jsv-obj-kind', el).textContent = o.kind;
        const box = qs('.jsv-obj-entries', el);
        box.textContent = '';
        box.hidden = !o.entries.length;
        o.entries.forEach((e) => {
          box.append(h('div', { class: 'jsv-entry', 'data-type': e.type },
            h('span', { class: 'jsv-entry-k' }, e.k),
            e.ref ? h('span', { class: 'jsv-entry-v' }, h('button', { type: 'button', class: 'jsv-ref', 'data-ref': e.ref, 'aria-label': 'Reference to heap object #' + e.ref }, '#' + e.ref), ' ', e.text) : h('span', { class: 'jsv-entry-v' }, e.text)));
        });
      }

      render(step) {
        this.scopes.set(step ? step.scopes.filter((g) => g.vars.length || g.kind === 'global').filter((g) => g.vars.length) : []);
        const heap = step ? step.heap : [];
        this.heap.set(heap);
        if (this.heapCount) JB.pg.jsVisualize.tween(this.heapCount, heap.length);
      }

      relabel() {
        this.el.querySelectorAll('[data-empty]').forEach((s) => { s.textContent = this.opts.t(s.dataset.empty); });
        this.scopesEl.querySelectorAll('.jsv-scope').forEach((el) => { qs('.jsv-scope-kind', el).textContent = this.opts.t(SCOPE_KEY[el.dataset.kind] || 'scopeBlock'); });
        this.el.querySelectorAll('.jsv-tdz').forEach((s) => { s.textContent = this.opts.t('uninit'); });
      }
    }
    return MemoryView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
