/**
 * IndexPanel: the indexes on every collection the query touches (switches to
 * drop / re-create them) and the advisor's recommendations with a one-click
 * "Create index". Emits 'toggle' { collection, name, on }, 'create' (advice),
 * 'copy' (text).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.IndexPanel', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs } = JB.require('dom');
    const { keyDoc } = JB.require('pg.mongoArchitect.planner');
    const { compact, ms } = JB.require('pg.mongoArchitect.cost');

    class IndexPanel extends Component {
      init() {
        this.list = qs('[data-ix-list]', this.el);
        this.adv = qs('[data-ix-advice]', this.el);
        this.listen(this.list, 'change', 'input[data-ix]', (e, input) => this.emit('toggle', { collection: input.dataset.coll, name: input.dataset.ix, on: input.checked }));
        this.listen(this.adv, 'click', '[data-create]', (e, b) => this.emit('create', this.advice[+b.dataset.create]));
        this.listen(this.adv, 'click', '[data-copy]', (e, b) => this.emit('copy', this.advice[+b.dataset.copy].command));
      }

      render(engine, result, fresh) {
        const used = new Set();
        result.plan.nodes.forEach((n) => { if (n.stage === 'IXSCAN') used.add(n.collection + '/' + n.indexName); });
        this.list.innerHTML = engine.touched().map((coll) => {
          const stats = engine.collection(coll);
          return '<div class="ma-ix-group"><div class="ma-ix-coll"><i class="fa-solid fa-database" aria-hidden="true"></i>' + esc(coll) + '<span>' + compact(stats.docs) + ' docs</span></div>' +
            engine.indexList(coll).map((ix) => {
              const on = ix.enabled, isId = ix.name === '_id_', inUse = used.has(coll + '/' + ix.name);
              const isFresh = fresh && fresh.name === ix.name;
              return '<div class="ma-ix' + (on ? '' : ' is-off') + (inUse ? ' is-used' : '') + (isFresh ? ' is-fresh' : '') + '">' +
                '<label class="jb-switch"' + (isId ? ' data-tip="The _id index cannot be dropped"' : ' data-tip="' + (on ? 'Drop' : 'Re-create') + ' this index"') + '>' +
                  '<input type="checkbox" data-coll="' + esc(coll) + '" data-ix="' + esc(ix.name) + '"' + (on ? ' checked' : '') + (isId ? ' disabled' : '') + ' aria-label="Index ' + esc(ix.name) + ' on ' + esc(coll) + '"><span></span></label>' +
                '<div class="ma-ix-text"><code>' + esc(ix.name) + '</code><small>' + esc(keyDoc(ix.key)) + '</small></div>' +
                (inUse ? '<span class="jb-badge live"><i></i>in use</span>' : ix.origin === 'created' ? '<span class="jb-badge accent">new</span>' : '') +
              '</div>';
            }).join('') + '</div>';
        }).join('');

        this.advice = result.advice;
        const open = result.advice.filter((a) => !a.satisfied);
        if (!result.advice.length) {
          this.adv.innerHTML = '<div class="ma-advice ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><p>No filter or sort to index: this query has nothing for an index to speed up.</p></div>';
          return;
        }
        this.adv.innerHTML = result.advice.map((a, i) => {
          if (a.satisfied) {
            return '<div class="ma-advice ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><p><b>Index already optimal.</b> ' +
              (a.existing ? '<code>' + esc(a.existing) + '</code> matches the ' + a.order + ' shape for this query.' : 'No index shape would make this plan meaningfully cheaper.') + '</p></div>';
          }
          const chip = (cls, letter, f) => '<span class="ma-esr ' + cls + '" data-tip="' + ({ e: 'Equality', s: 'Sort', r: 'Range' }[cls]) + '"><b>' + letter + '</b>' + esc(f) + '</span>';
          const parts = a.key.map(([f, d]) => {
            if (a.parts.equality.includes(f)) return chip('e', 'E', f);
            if (a.parts.sort.some((s) => s[0] === f)) return chip('s', 'S', f + (d < 0 ? ' ↓' : ' ↑'));
            return chip('r', 'R', f);
          }).join('<i class="fa-solid fa-chevron-right ma-esr-sep" aria-hidden="true"></i>');
          const gain = a.after ? '<div class="ma-gain"><span>' + ms(a.before.estMs) + '</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i><b>' + ms(a.after.estMs) + '</b><small>' + compact(Math.max(a.before.keys || 0, a.before.docs)) + ' → ' + compact(Math.max(a.after.keys, a.after.docs)) + ' reads</small></div>' : '';
          return '<div class="ma-advice' + (open[0] === a ? ' is-primary' : '') + '">' +
            '<div class="ma-advice-head"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i><b>' + (a.kind === 'lookup' ? 'Index the join' : 'Recommended index') + '</b><span class="jb-badge accent" data-tip="' + (a.order === 'ESR' ? 'Equality, Sort, Range' : 'Equality, Range, Sort') + '">' + a.order + '</span></div>' +
            '<div class="ma-esr-row">' + parts + '</div>' +
            '<pre class="ma-cmd"><code>' + esc(a.command) + '</code></pre>' +
            '<p class="ma-why">' + esc(a.rationale) + '</p>' + gain +
            '<div class="ma-advice-actions"><button type="button" class="jb-btn primary sm" data-create="' + i + '"' + (open[0] === a ? ' data-tip="Shortcut: I"' : '') + '><i class="fa-solid fa-plus" aria-hidden="true"></i> Create index</button>' +
            '<button type="button" class="jb-icon-btn sm" data-copy="' + i + '" aria-label="Copy createIndex command" data-tip="Copy command"><i class="fa-regular fa-copy" aria-hidden="true"></i></button></div>' +
          '</div>';
        }).join('');
        JB.motion.refresh(this.adv);
      }
    }
    return IndexPanel;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
