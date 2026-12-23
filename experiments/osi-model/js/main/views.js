/** State, trace and views. */
JB.module('pg.osiModel.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const M = JB.pg.osiModel;
  const { layers, scenarios, copy, Transmission } = M;

  const store = app.store = new JB.core.Store('jb.osi-model');

  /* ---------- state ---------- */
  const urlScenario = new URLSearchParams(location.search).get('scenario');
  const state = app.state = {
    scenario: scenarios.byId(urlScenario) || scenarios.byId(store.get('scenario')) || scenarios.byId(scenarios.DEFAULT),
    speed: copy.speeds.includes(store.get('speed')) ? store.get('speed') : 1,
    follow: store.get('follow', true) !== false,
    selected: null,     // layer the user opened (null = follow the trace)
    shownLayer: null,   // layer currently in the header inspector
    active: null,       // layer being processed right now
    instant: false,
  };
  app.steps = [];
  app.starts = [];
  app.refs = {};
  app.stopTick = null; // unsubscribe from JB.core.ticker while not running

  /*
   * Simulation clock. Frames come from the shared ticker, but time is measured
   * with performance.now() (capped per tick) instead of the ticker's 50 ms-clamped
   * dt, and a light heartbeat keeps time flowing when rAF is throttled (background
   * targets, low-power mode). Hidden tabs do not advance.
   */
  app.lastT = 0;
  app.beat = 0;

  /* ---------- core + views ---------- */
  app.tx = new Transmission([], { speed: state.speed });
  app.stack = new M.LayerStack(qs('#osi-stack'), { layers }).mount();
  app.topo = new M.Topology(qs('#osi-net'), { layers, copy }).mount();
  app.nest = new M.PduView(qs('#osi-nest'), { meta: qs('#osi-pdu-meta') }).mount();
  app.insp = new M.Inspector(qs('.osi-insp'), { layers }).mount();
  app.scenarioSeg = new M.SegControl(qs('#osi-scenario'), { options: scenarios.list.map((s) => ({ value: s.id, label: s.short, icon: s.icon, tip: s.tip })), value: state.scenario.id }).mount();
  app.speedSeg = new M.SegControl(qs('#osi-speed'), { options: copy.speeds.map((v) => ({ value: v, label: v + '×' })), value: state.speed }).mount();

  const ui = app.ui = {
    play: qs('#osi-play'), prev: qs('#osi-prev'), next: qs('#osi-next'), reset: qs('#osi-reset'),
    scrub: qs('#osi-scrub'), count: qs('#osi-step-count'), label: qs('#osi-step-label'),
    status: qs('#osi-status'), follow: qs('#osi-follow'), ip: qs('#osi-ip'),
    bits: qs('#osi-bits'), bitsText: qs('#osi-bits-text'), flightName: qs('#osi-flight-name'), flightBytes: qs('#osi-flight-bytes'),
    stage: qs('#osi-stage'),
  };
  ui.follow.checked = state.follow;
});
