/** Scopes and their variables. */
JB.module('pg.jsVisualize.parts.MemoryViewScopes', (JB) => {
  const KeyedList = JB.require('pg.jsVisualize.KeyedList');
  const { h, qs, replay } = JB.require('dom');
  const { SCOPE_KEY } = JB.require('pg.jsVisualize.parts.MemoryViewKit');
  const MemoryViewObjects = JB.require('pg.jsVisualize.parts.MemoryViewObjects');

  class MemoryViewScopes extends MemoryViewObjects {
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
  }

  return MemoryViewScopes;
});
