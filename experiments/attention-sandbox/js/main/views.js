/** The model and its views. */
JB.module('pg.attentionSandbox.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const config = NS.config;

  /* ---------- state ---------- */
  const store = app.store = new JB.core.Store(config.STORE_KEY);
  app.model = new NS.AttentionModel(store.get('state', null) || {});
  const clampSpeed = app.clampSpeed = (v) => JB.math.clamp(Number(v) || config.SPEED.value, config.SPEED.min, config.SPEED.max);
  app.speed = clampSpeed(store.get('speed', config.SPEED.value));

  /* ---------- views ---------- */
  app.controls = new NS.Controls(qs('#as-controls')).mount();
  app.strip = new NS.TokenStrip(qs('#as-tokens')).mount();
  app.map = new NS.EmbeddingMap(qs('#as-map')).mount();
  app.flow = new NS.AttentionFlow(qs('#as-flow')).mount();
  app.heat = new NS.Heatmap(qs('#as-heat-panel')).mount();
  app.inspector = new NS.Inspector(qs('#as-inspector')).mount();
  app.log = new NS.LogPanel(qs('#as-log')).mount();
  app.runner = new NS.PipelineRunner(qs('#as-progress')).mount();
  app.status = qs('#as-status');
  app.input = qs('#as-input');

  /* ---------- focus: hover (transient) > pinned (click / arrows); a heatmap cell overrides both ---------- */
  const focus = app.focus = { hover: -1, pinned: -1, cell: null };
  app.onHover = (i) => { focus.hover = i; app.paintFocus(); };
  app.onPick = (i) => { focus.hover = -1; focus.pinned = i < 0 || i === focus.pinned ? -1 : i; app.paintFocus(); };
});
