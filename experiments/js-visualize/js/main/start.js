/** Saved choices and the first picture. */
JB.module('pg.jsVisualize.main.start', (JB) => (app) => {
  const P = JB.pg.jsVisualize;

  /* ---------- go ---------- */
  const saved = app.store.get('code');
  app.setLang(app.lang, { silent: true });
  app.loadPreset(app.presetId, { silent: true });
  if (typeof saved === 'string' && saved !== P.presets.byId(app.presetId).code) { app.editor.setValue(saved); app.store.set('code', saved); }
  app.setSpeed(app.store.get('speed', 1), { silent: true });
  app.renderStep(null);
  JB.motion.refresh(app.root);

  P.app = { session: app.session, player: app.player, editor: app.editor, dialog: app.dialog, trace: app.trace, loadPreset: app.loadPreset, setLang: app.setLang, setSpeed: app.setSpeed, get lang() { return app.lang; }, get stale() { return app.stale; } };
});
