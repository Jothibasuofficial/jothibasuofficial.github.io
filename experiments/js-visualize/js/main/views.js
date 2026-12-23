/** The session and its views. */
JB.module('pg.jsVisualize.main.views', (JB) => (app) => {
  const P = JB.pg.jsVisualize;
  const { qs } = JB.dom;
  const { Session, AutoPlayer } = P.session;
  const { ui } = P.narrator;

  const store = app.store = new JB.core.Store('jb.js-visualize');

  /* ---------- state ---------- */
  app.lang = P.i18n.langs.includes(store.get('lang')) ? store.get('lang') : 'en';
  app.presetId = P.presets.byId(store.get('preset')) ? store.get('preset') : 'primitives';
  app.stale = false;

  /* ---------- core ---------- */
  const session = app.session = new Session({ maxSteps: 2500 });
  app.player = new AutoPlayer(session, { base: 1500 });

  /* ---------- views ---------- */
  const root = app.root = qs('#main');
  app.translator = new P.Translator(root, { t: (l, k) => ui(l, k) }).mount();
  app.editor = new P.CodeEditor(qs('#editor')).mount();
  app.transport = new P.Transport(qs('#transport'), { t: app.t }).mount();
  app.narration = new P.NarrationView(qs('#narration')).mount();
  app.stack = new P.StackView(qs('#call-stack'), { t: app.t }).mount();
  app.memory = new P.MemoryView(qs('#memory'), { t: app.t }).mount();
  app.loop = new P.EventLoopView(qs('#event-loop'), { t: app.t }).mount();
  app.consoleView = new P.ConsoleView(qs('#console'), { t: app.t, count: qs('#log-count') }).mount();
  app.dialog = new P.ModeDialog(null, { t: app.t }).mount();
  app.langSeg = new P.Segmented(qs('#lang')).mount();
  app.presetSel = qs('#preset');
  app.lineNo = qs('#line-no');
  app.lineBadge = qs('#line-indicator');
  app.staleBadge = qs('#stale');
});
