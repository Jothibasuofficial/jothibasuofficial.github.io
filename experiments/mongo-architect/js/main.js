/**
 * MongoQuery Architect composition root: wires the pure engine (core/) to the
 * views (ui/), registers keyboard shortcuts and persists the last example.
 * Nothing here computes a plan; it only connects events.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const { qs, qsa, esc } = JB.dom;
    const MA = JB.pg.mongoArchitect;
    const { compact, ms } = MA.cost;
    const store = new JB.core.Store('jb.mongo-architect');

    /* ---------- engine + views ---------- */
    const engine = new MA.Architect();
    const presetBar = new MA.PresetBar(qs('#ma-presets'), { presets: engine.presets }).mount();
    const editor = new MA.QueryEditor(qs('#ma-editor')).mount();
    const tree = new MA.PlanTree(qs('#ma-stage')).mount();
    const detail = new MA.StageDetail(qs('#ma-detail')).mount();
    const indexes = new MA.IndexPanel(qs('.ma-indexes')).mount();
    const metrics = new MA.MetricsPanel(qs('.ma-metrics')).mount();
    const status = qs('#ma-status');
    const editToggle = qs('#ma-edit');
    const modeBadge = qs('#ma-mode');

    /* ---------- legend (stage families; hover / focus highlights the map) ---------- */
    const legend = qs('#ma-legend');
    legend.innerHTML = MA.stages.LEGEND.map((s) => {
      const i = MA.stages.info(s);
      return '<button type="button" class="ma-legend-item" role="listitem" data-family="' + s + '" data-tone="' + i.tone + '" aria-label="Highlight ' + esc(i.legend) + ' steps"><i class="ma-swatch" aria-hidden="true"></i>' + esc(i.legend) + '</button>';
    }).join('');
    let pinned = null;
    const hl = (f) => { tree.highlight(f); qsa('.ma-legend-item', legend).forEach((b) => b.classList.toggle('is-on', b.dataset.family === f)); };
    legend.addEventListener('mouseover', (e) => { const b = e.target.closest('.ma-legend-item'); if (b) hl(b.dataset.family); });
    legend.addEventListener('mouseleave', () => hl(pinned));
    legend.addEventListener('focusin', (e) => { const b = e.target.closest('.ma-legend-item'); if (b) hl(b.dataset.family); });
    legend.addEventListener('focusout', () => hl(pinned));
    legend.addEventListener('click', (e) => { const b = e.target.closest('.ma-legend-item'); if (!b) return; pinned = pinned === b.dataset.family ? null : b.dataset.family; b.setAttribute('aria-pressed', String(pinned === b.dataset.family)); hl(pinned); });

    /* ---------- engine -> views ---------- */
    engine.on('preset', ({ preset }) => {
      editor.setText(preset.query);
      detail.reset();
      tree.select(null);
      store.set('preset', preset.id);
    });

    let freshIndex = null;
    engine.on('result', ({ result, previous, reason }) => {
      editor.clearError();
      qs('#ma-stage').classList.remove('is-stale');
      tree.render(result.plan);
      metrics.render(result, previous, reason);
      indexes.render(engine, result, freshIndex);
      freshIndex = null;
      presetBar.setActive(engine.preset && engine.preset.id, engine.isCustom);
      status.className = 'ma-status';
      status.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>' + esc(result.summary) + '</span>';
      const m = result.metrics;
      const label = reason === 'preset' ? 'Loaded ' + (engine.preset ? engine.preset.label : 'query') : { create: 'Index created', drop: 'Index dropped', enable: 'Index re-created', reset: 'Indexes reset', edit: 'Query edited', run: 'Re-analyzed', shortcut: 'Re-analyzed' }[reason] || 'Analyzed';
      metrics.addLog(label + ': ' + (m.collscan ? 'COLLSCAN' : 'IXSCAN ' + m.indexUsed) + ', ' + compact(m.examined) + ' read → ' + compact(m.nReturned) + ' (' + ms(m.estMs) + ')', m.grade === 'A' || m.grade === 'B' ? 'ok' : m.grade === 'C' ? 'warn' : 'err');
      if (detail.current) {
        const same = result.plan.nodes.find((n) => n.id === detail.current.id);
        if (same) { tree.select(same.id); } else detail.reset();
      }
    });

    engine.on('error', ({ error }) => {
      editor.showError(error);
      qs('#ma-stage').classList.add('is-stale');
      const at = MA.literal.lineCol(engine.text, error.pos);
      status.className = 'ma-status is-error';
      status.innerHTML = '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span>Line ' + at.line + ', col ' + at.col + ': ' + esc(error.message) + '</span>';
    });

    /* ---------- view -> engine ---------- */
    tree.on('select', (n) => (n ? detail.show(n) : detail.reset()));
    detail.on('close', () => tree.select(null));
    presetBar.on('pick', (id) => loadPreset(id));

    function loadPreset(id) {
      if (editor.editable) setEditing(false);
      engine.loadPreset(id);
    }

    function analyze(reason) {
      engine.setText(editor.value);
      const r = engine.analyze(reason || 'run');
      editor.flash();
      if (reason === 'run' || reason === 'shortcut') {
        if (r) JB.toast('Plan analyzed: ' + r.metrics.stages + ' steps, ' + r.metrics.speed.toLowerCase(), { type: 'success', icon: 'fa-play' });
        else JB.toast('Fix the query first: ' + engine.error.message, { type: 'error' });
      }
      return r;
    }

    function setEditing(on) {
      editToggle.checked = on;
      editor.setEditable(on);
      modeBadge.textContent = on ? 'Editing' : 'Read-only';
      modeBadge.classList.toggle('accent', on);
      if (on) qs('#ma-editor').removeAttribute('data-tip'); else qs('#ma-editor').dataset.tip = 'Read-only example. Switch on Edit (E) to change it.';
    }
    editToggle.addEventListener('change', () => setEditing(editToggle.checked));

    let debounce = 0;
    editor.on('input', () => { clearTimeout(debounce); debounce = setTimeout(() => analyze('edit'), 380); });

    qs('#ma-run').addEventListener('click', () => analyze('run'));
    qs('#ma-copy').addEventListener('click', copyExplain);
    qs('#ma-zoom-in').addEventListener('click', () => tree.zoomBy(1.25));
    qs('#ma-zoom-out').addEventListener('click', () => tree.zoomBy(0.8));
    qs('#ma-zoom-reset').addEventListener('click', () => tree.reset());
    qs('#ma-reset-ix').addEventListener('click', resetIndexes);

    indexes.on('toggle', ({ collection, name, on }) => {
      engine.toggleIndex(collection, name, on);
      JB.toast((on ? 'Re-created ' : 'Dropped ') + name, { type: on ? 'success' : 'info', icon: on ? 'fa-plus' : 'fa-trash-can' });
    });
    indexes.on('create', (advice) => createFromAdvice(advice));
    indexes.on('copy', (text) => copy(text, 'createIndex command copied'));

    function createFromAdvice(advice) {
      const a = advice || (engine.result && engine.result.advice.find((x) => !x.satisfied));
      if (!a) { JB.toast('Nothing to create: the indexes already fit this query', { type: 'info', icon: 'fa-circle-check' }); return; }
      const before = engine.result.metrics;
      freshIndex = { name: a.name };
      engine.createIndex(a.collection, a.key);
      const after = engine.result.metrics;
      const was = Math.max(before.examined, 1), now = Math.max(after.examined, 1);
      JB.toast('Created ' + a.name + (now < was ? ': ' + compact(Math.round(was / now)) + '× fewer reads' : ''), { type: 'success', icon: 'fa-wand-magic-sparkles', duration: 3200 });
    }

    function resetIndexes() {
      engine.resetIndexes();
      JB.toast('Indexes restored to the example', { icon: 'fa-rotate-left' });
    }

    /* ---------- clipboard ---------- */
    function copy(text, okMsg) {
      const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta); ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        ta.remove();
        JB.toast(ok ? okMsg : 'Copy blocked by the browser', { type: ok ? 'success' : 'error', icon: ok ? 'fa-copy' : null });
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => JB.toast(okMsg, { type: 'success', icon: 'fa-copy' }), fallback);
      else fallback();
    }
    function copyExplain() {
      const e = engine.explain();
      if (!e) { JB.toast('Nothing to copy: the query does not parse', { type: 'error' }); return; }
      copy(JSON.stringify(e, null, 2), 'Simulated explain() JSON copied');
    }

    /* ---------- theme: charts and particles re-read token colours ---------- */
    JB.theme.onChange(() => { metrics.retheme(); tree.retheme(); });

    /* ---------- shortcuts (reserved: ? [ ] shift+d) ---------- */
    const sc = JB.shortcuts;
    engine.presets.forEach((p, i) => sc.register({ key: String(i + 1), label: i ? p.label : 'Load example 1–' + engine.presets.length + ' (number keys)', hidden: i > 0, run: () => loadPreset(p.id) }));
    sc.register({ key: 'r', label: 'Analyze flow (re-run the planner)', run: () => analyze('shortcut') });
    sc.register({ key: 'mod+enter', label: 'Analyze while editing', allowInInputs: true, run: () => analyze('shortcut') });
    sc.register({ key: 'e', label: 'Toggle edit mode', run: () => setEditing(!editor.editable) });
    sc.register({ key: 'escape', label: 'Leave the editor / close the explanation', allowInInputs: true, when: () => document.activeElement === editor.ta || !!detail.current, run: () => { if (document.activeElement === editor.ta) { editor.ta.blur(); setEditing(false); } else tree.select(null); } });
    sc.register({ key: 'i', label: 'Create the recommended index', run: () => createFromAdvice() });
    sc.register({ key: 'x', label: 'Reset indexes to the example', run: resetIndexes });
    sc.register({ key: 'c', label: 'Copy explain() JSON', run: copyExplain });
    sc.register({ key: ['=', '+'], label: 'Zoom in', run: () => tree.zoomBy(1.25) });
    sc.register({ key: '-', label: 'Zoom out', run: () => tree.zoomBy(0.8) });
    sc.register({ key: '0', label: 'Fit the plan to view', run: () => tree.reset() });
    sc.register({ key: 'g', label: 'Focus the plan root (then arrow keys walk the tree)', run: () => { const r = engine.result; if (r) tree.focusNode(r.plan.root.id); } });

    /* ---------- go ---------- */
    const fromUrl = new URLSearchParams(location.search).get('preset');
    const start = [fromUrl, store.get('preset')].find((id) => id && MA.presets.byId(id)) || MA.presets.DEFAULT_ID;
    engine.loadPreset(start);
    MA.app = { engine, tree, editor, detail, indexes, metrics, presetBar, loadPreset, analyze, setEditing };
  });
})(globalThis.JB);
