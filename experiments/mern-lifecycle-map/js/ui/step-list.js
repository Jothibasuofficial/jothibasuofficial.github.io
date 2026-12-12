/**
 * StepList: the ordered list of lifecycle steps. Doubles as a chapter index:
 * click (or Enter) any step to jump there. Emits 'select' (index).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.StepList', function (JB) {
    const Component = JB.require('core.Component');
    const { esc } = JB.require('dom');
    const { NODES } = JB.require('pg.mernLifecycleMap.nodes');
    const { scrollWithin } = JB.require('pg.mernLifecycleMap.panels');

    class StepList extends Component {
      static defaults = { reduced: false, metaEl: null };
      init() { this.listen(this.el, 'click', '[data-i]', (e, b) => this.emit('select', Number(b.dataset.i))); }

      setScenario(sc) {
        this.el.innerHTML = sc.steps.map((s, i) => {
          const n = NODES[s.node || s.to];
          const hop = s.kind === 'transit' ? '<small>' + esc(NODES[s.from].label) + ' → ' + esc(n.label) + '</small>' : '<small>' + esc(n.label) + '</small>';
          return '<li style="--d:' + i * 25 + 'ms"><button type="button" data-i="' + i + '" class="t-' + n.tone + (s.kind === 'transit' ? ' ' + s.dir : '') + '" aria-label="Step ' + (i + 1) + ': ' + esc(s.title) + '">' +
            '<span class="num">' + (i + 1) + '</span><span class="ic"><i class="' + (s.kind === 'transit' ? 'fa-solid fa-arrow-right-arrow-left' : n.icon) + '" aria-hidden="true"></i></span>' +
            '<span class="txt"><b>' + esc(s.title) + '</b>' + hop + '</span></button></li>';
        }).join('');
        this.items = Array.from(this.el.querySelectorAll('button'));
        this.key = null;
        this.el.scrollTop = 0;
        if (this.opts.metaEl) this.opts.metaEl.textContent = sc.steps.length + ' steps';
      }

      render(w) {
        const key = w.index + ':' + (w.progress >= 1);
        if (key === this.key) return;
        this.key = key;
        this.items.forEach((b, i) => {
          const done = i < w.index || (i === w.index && w.progress >= 1);
          b.classList.toggle('done', done);
          b.classList.toggle('current', i === w.index);
          if (i === w.index) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        });
        if (w.index >= 0) scrollWithin(this.el, this.items[w.index].parentNode, !this.opts.reduced);
        else this.el.scrollTop = 0;
      }
    }
    return StepList;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
