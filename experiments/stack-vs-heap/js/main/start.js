/** Saved choices and the first trace. */
JB.module('pg.stackVsHeap.main.start', (JB) => (app) => {
  const P = JB.pg.stackVsHeap;

  const saved = app.store.get('code', null);   // read before loadPreset() clears it
  app.loadPreset(app.startId);
  if (!app.urlPreset && typeof saved === 'string' && saved !== app.state.preset.code) {
    app.editor.value = saved;
    app.store.set('code', saved);
    app.visualize({ quiet: true });
  }
  app.setStale(false);

  P.app = { tracer: app.tracer, timeline: app.timeline, editor: app.editor, stack: app.stack, heap: app.heap, arrows: app.arrows, inspector: app.inspector, transport: app.transport, store: app.store, visualize: app.visualize, loadPreset: app.loadPreset, runGC: app.runGC, setAutoGC: app.setAutoGC, tidy: app.tidy, state: app.state };
});
