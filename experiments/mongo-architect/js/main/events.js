/** What the engine and views report. */
JB.module('pg.mongoArchitect.main.events', (JB) => (app) => {
  const { qs, esc } = JB.dom;
  const MA = JB.pg.mongoArchitect;
  const { compact, ms } = MA.cost;

  app.legend.addEventListener('mouseover', (e) => { const b = e.target.closest('.ma-legend-item'); if (b) app.hl(b.dataset.family); });
  app.legend.addEventListener('mouseleave', () => app.hl(app.pinned));
  app.legend.addEventListener('focusin', (e) => { const b = e.target.closest('.ma-legend-item'); if (b) app.hl(b.dataset.family); });
  app.legend.addEventListener('focusout', () => app.hl(app.pinned));
  app.legend.addEventListener('click', (e) => { const b = e.target.closest('.ma-legend-item'); if (!b) return; app.pinned = app.pinned === b.dataset.family ? null : b.dataset.family; b.setAttribute('aria-pressed', String(app.pinned === b.dataset.family)); app.hl(app.pinned); });

  /* ---------- engine -> views ---------- */
  app.engine.on('preset', ({ preset }) => {
    app.editor.setText(preset.query);
    app.detail.reset();
    app.tree.select(null);
    app.store.set('preset', preset.id);
  });

  app.freshIndex = null;
  app.engine.on('result', ({ result, previous, reason }) => {
    app.editor.clearError();
    qs('#ma-stage').classList.remove('is-stale');
    app.tree.render(result.plan);
    app.metrics.render(result, previous, reason);
    app.indexes.render(app.engine, result, app.freshIndex);
    app.freshIndex = null;
    app.presetBar.setActive(app.engine.preset && app.engine.preset.id, app.engine.isCustom);
    app.status.className = 'ma-status';
    app.status.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>' + esc(result.summary) + '</span>';
    const m = result.metrics;
    const label = reason === 'preset' ? 'Loaded ' + (app.engine.preset ? app.engine.preset.label : 'query') : { create: 'Index created', drop: 'Index dropped', enable: 'Index re-created', reset: 'Indexes reset', edit: 'Query edited', run: 'Re-analyzed', shortcut: 'Re-analyzed' }[reason] || 'Analyzed';
    app.metrics.addLog(label + ': ' + (m.collscan ? 'COLLSCAN' : 'IXSCAN ' + m.indexUsed) + ', ' + compact(m.examined) + ' read → ' + compact(m.nReturned) + ' (' + ms(m.estMs) + ')', m.grade === 'A' || m.grade === 'B' ? 'ok' : m.grade === 'C' ? 'warn' : 'err');
    if (app.detail.current) {
      const same = result.plan.nodes.find((n) => n.id === app.detail.current.id);
      if (same) { app.tree.select(same.id); } else app.detail.reset();
    }
  });

  app.engine.on('error', ({ error }) => {
    app.editor.showError(error);
    qs('#ma-stage').classList.add('is-stale');
    const at = MA.literal.lineCol(app.engine.text, error.pos);
    app.status.className = 'ma-status is-error';
    app.status.innerHTML = '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span>Line ' + at.line + ', col ' + at.col + ': ' + esc(error.message) + '</span>';
  });

  /* ---------- view -> engine ---------- */
  app.tree.on('select', (n) => (n ? app.detail.show(n) : app.detail.reset()));
  app.detail.on('close', () => app.tree.select(null));
  app.presetBar.on('pick', (id) => app.loadPreset(id));
});
