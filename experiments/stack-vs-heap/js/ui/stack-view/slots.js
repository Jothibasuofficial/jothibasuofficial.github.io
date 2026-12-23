/** Slots of a frame. */
JB.module('pg.stackVsHeap.parts.StackViewSlots', (JB) => {
  const Component = JB.require('core.Component');
  const { h, replay } = JB.require('dom');

  const sig = (v) => (v.kind === 'ref' ? 'r' + v.ref : v.type + ':' + v.display);

  class StackViewSlots extends Component {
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
  }

  return StackViewSlots;
});
