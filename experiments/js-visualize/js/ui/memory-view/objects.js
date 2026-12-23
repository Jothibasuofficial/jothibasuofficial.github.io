/** Heap objects. */
JB.module('pg.jsVisualize.parts.MemoryViewObjects', (JB) => {
  const Component = JB.require('core.Component');
  const { h, qs } = JB.require('dom');

  class MemoryViewObjects extends Component {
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
  }

  return MemoryViewObjects;
});
