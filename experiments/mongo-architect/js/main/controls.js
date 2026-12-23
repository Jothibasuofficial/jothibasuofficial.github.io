/** Buttons and switches. */
JB.module('pg.mongoArchitect.main.controls', (JB) => (app) => {
  const { qs } = JB.dom;
  const sc = JB.shortcuts;

  app.editToggle.addEventListener('change', () => app.setEditing(app.editToggle.checked));

  let debounce = 0;
  app.editor.on('input', () => { clearTimeout(debounce); debounce = setTimeout(() => app.analyze('edit'), 380); });

  qs('#ma-run').addEventListener('click', () => app.analyze('run'));
  qs('#ma-copy').addEventListener('click', app.copyExplain);
  qs('#ma-zoom-in').addEventListener('click', () => app.tree.zoomBy(1.25));
  qs('#ma-zoom-out').addEventListener('click', () => app.tree.zoomBy(0.8));
  qs('#ma-zoom-reset').addEventListener('click', () => app.tree.reset());
  qs('#ma-reset-ix').addEventListener('click', app.resetIndexes);

  app.indexes.on('toggle', ({ collection, name, on }) => {
    app.engine.toggleIndex(collection, name, on);
    JB.toast((on ? 'Re-created ' : 'Dropped ') + name, { type: on ? 'success' : 'info', icon: on ? 'fa-plus' : 'fa-trash-can' });
  });
  app.indexes.on('create', (advice) => app.createFromAdvice(advice));
  app.indexes.on('copy', (text) => app.copy(text, 'createIndex command copied'));

  /* ---------- theme: charts and particles re-read token colours ---------- */
  JB.theme.onChange(() => { app.metrics.retheme(); app.tree.retheme(); });
  app.engine.presets.forEach((p, i) => sc.register({ key: String(i + 1), label: i ? p.label : 'Load example 1–' + app.engine.presets.length + ' (number keys)', hidden: i > 0, run: () => app.loadPreset(p.id) }));
});
