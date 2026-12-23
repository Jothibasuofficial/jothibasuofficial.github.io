/** Cards: creating and filling them. */
JB.module('pg.stackVsHeap.parts.HeapViewCards', (JB) => {
  const Component = JB.require('core.Component');
  const { h, replay } = JB.require('dom');

  const valSig = (v) => (v.kind === 'ref' ? 'r' + v.ref : v.type + ':' + v.display);
  const ICON = { array: 'fa-list-ol', function: 'fa-code', class: 'fa-shapes', map: 'fa-table-list', set: 'fa-circle-nodes', date: 'fa-clock', object: 'fa-cube' };

  class HeapViewCards extends Component {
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

    card(id) { const c = this.cards.get(id); return c && !c.classList.contains('svh-collect') ? c : null; }
    fieldPort(id, key) { const c = this.card(id); return c && c.querySelector('li[data-key="' + CSS.escape(key) + '"] .svh-port'); }
  }

  return HeapViewCards;
});
