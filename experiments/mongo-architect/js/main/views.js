/** The engine and its views. */
JB.module('pg.mongoArchitect.main.views', (JB) => (app) => {
  const { qs, esc } = JB.dom;
  const MA = JB.pg.mongoArchitect;

  app.store = new JB.core.Store('jb.mongo-architect');

  /* ---------- engine + views ---------- */
  const engine = app.engine = new MA.Architect();
  app.presetBar = new MA.PresetBar(qs('#ma-presets'), { presets: engine.presets }).mount();
  app.editor = new MA.QueryEditor(qs('#ma-editor')).mount();
  app.tree = new MA.PlanTree(qs('#ma-stage')).mount();
  app.detail = new MA.StageDetail(qs('#ma-detail')).mount();
  app.indexes = new MA.IndexPanel(qs('.ma-indexes')).mount();
  app.metrics = new MA.MetricsPanel(qs('.ma-metrics')).mount();
  app.status = qs('#ma-status');
  app.editToggle = qs('#ma-edit');
  app.modeBadge = qs('#ma-mode');

  /* ---------- legend (stage families; hover / focus highlights the map) ---------- */
  const legend = app.legend = qs('#ma-legend');
  legend.innerHTML = MA.stages.LEGEND.map((s) => {
    const i = MA.stages.info(s);
    return '<button type="button" class="ma-legend-item" role="listitem" data-family="' + s + '" data-tone="' + i.tone + '" aria-label="Highlight ' + esc(i.legend) + ' steps"><i class="ma-swatch" aria-hidden="true"></i>' + esc(i.legend) + '</button>';
  }).join('');
  app.pinned = null;
});
