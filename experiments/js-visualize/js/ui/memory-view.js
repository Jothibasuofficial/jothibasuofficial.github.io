/**
 * MemoryView: scopes (Local / Block / Closure / Global, like DevTools) and the
 * heap. Primitives are shown inline; objects, arrays, functions and promises
 * are drawn as heap cards and variables hold a "#id" reference chip.
 * Hovering or focusing a reference lights up the object it points to.
 */
JB.module('pg.jsVisualize.MemoryView', (JB) => {
  const KeyedList = JB.require('pg.jsVisualize.KeyedList');
  const { h, qs, replay } = JB.require('dom');
  const { SCOPE_KEY } = JB.require('pg.jsVisualize.parts.MemoryViewKit');
  const MemoryViewScopes = JB.require('pg.jsVisualize.parts.MemoryViewScopes');

  class MemoryView extends MemoryViewScopes {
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
