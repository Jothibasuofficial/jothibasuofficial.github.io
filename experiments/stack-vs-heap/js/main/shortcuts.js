/** Keyboard shortcuts. */
JB.module('pg.stackVsHeap.main.shortcuts', (JB) => (app) => {
  const P = JB.pg.stackVsHeap;
  const { presets } = P;
  const sc = JB.shortcuts;

  sc.register({ key: 'mod+enter', label: 'Visualize memory', run: () => app.visualize(), allowInInputs: true });
  sc.register({ key: ['arrowright', 'n'], label: 'Next step', run: () => { app.transport.pause(); app.timeline.next(); }, when: app.has });
  sc.register({ key: ['arrowleft', 'p'], label: 'Previous step', run: () => { app.transport.pause(); app.timeline.prev(); }, when: app.has });
  sc.register({ key: 'home', label: 'First step', run: () => { app.transport.pause(); app.timeline.first(); }, when: app.has });
  sc.register({ key: 'end', label: 'Last step', run: () => { app.transport.pause(); app.timeline.last(); }, when: app.has });
  sc.register({ key: 'space', label: 'Play / pause autoplay', run: () => app.transport.toggle(), when: app.has });
  sc.register({ key: 'g', label: 'Run garbage collector', run: app.runGC, when: app.has });
  sc.register({ key: 'a', label: 'Toggle auto GC', run: () => app.setAutoGC(!app.timeline.autoGC) });
  sc.register({ key: 'l', label: 'Tidy heap layout', run: app.tidy });
  sc.register({ key: 'e', label: 'Focus the code editor', run: () => app.editor.focus() });
  sc.register({ key: 'r', label: 'Restore the example code', run: () => app.loadPreset(app.state.preset.id, { announce: true }) });
  sc.register({ key: 'escape', label: 'Clear object selection', run: app.clearSelection, when: () => app.state.selected != null });
  presets.list.slice(0, 9).forEach((p, i) => sc.register({ key: String(i + 1), label: i === 0 ? 'Load example 1–9' : '', hidden: i > 0, run: () => app.loadPreset(p.id, { announce: true }) }));

  /* ---------- boot ---------- */
  const urlPreset = app.urlPreset = new URLSearchParams(location.search).get('preset');
  app.startId = presets.byId(urlPreset) ? urlPreset : (presets.byId(app.store.get('preset')) ? app.store.get('preset') : presets.defaultId);
});
