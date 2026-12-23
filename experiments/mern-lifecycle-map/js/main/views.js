/** The engine and its views. */
JB.module('pg.mernLifecycleMap.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const ns = JB.pg.mernLifecycleMap;
  const P = ns.panels;
  const scenarios = ns.scenarios;

  const store = app.store = new JB.core.Store('jb.mern-lifecycle-map');
  const reduced = app.reduced = JB.dom.prefersReducedMotion();

  /* ---------- state ---------- */
  const fromUrl = new URLSearchParams(location.search).get('scenario');
  app.engine = new ns.Lifecycle(scenarios, {
    scenario: scenarios.byId(fromUrl) ? fromUrl : store.get('scenario', 'register'),
    speed: store.get('speed', 1),
    autoPause: store.get('autoPause', false),
  });

  /* ---------- views ---------- */
  app.map = new ns.MapView(qs('#stage'), { reduced }).mount();
  app.picker = new P.ScenarioPicker(qs('#scenarios'), { scenarios }).mount();
  app.code = new P.CodePanel(qs('#code'), { reduced, fileEl: qs('#code-file') }).mount();
  app.logs = new P.LogPanel(qs('#log'), { boot: ns.copy.bootLogs, metaEl: qs('#log-meta') }).mount();
  app.insight = new P.InsightPanel(qs('#insight')).mount();
  app.payload = new P.PayloadPanel(qs('#payload'), { labelEl: qs('#payload-label') }).mount();
  app.hud = new P.Hud(qs('#stage .mlm-hud')).mount();
  app.steps = new ns.StepList(qs('#steps'), { reduced, metaEl: qs('#steps-meta') }).mount();
  app.transport = new ns.Transport(qs('#transport'), { speeds: ns.Lifecycle.SPEEDS }).mount();

  /* ---------- playback clock (shared ticker, only while playing) ---------- */
  // Uses real elapsed time (capped) rather than the ticker's clamped dt, so a slow
  // device still plays at the right speed instead of in slow motion.
  app.stopTick = null;
  app.last = 0;
});
