/** Keyboard shortcuts and the first picture. */
JB.module('pg.osiModel.main.shortcuts', (JB) => (app) => {
  const M = JB.pg.osiModel;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', label: 'Send request / pause / resume', run: app.act.toggle });
  sc.register({ key: 'arrowright', label: 'Step forward', run: app.act.next });
  sc.register({ key: 'arrowleft', label: 'Step back', run: app.act.prev });
  sc.register({ key: 'arrowup', label: 'Previous layer (towards L7)', run: () => app.act.step(1) });
  sc.register({ key: 'arrowdown', label: 'Next layer (towards L1)', run: () => app.act.step(-1) });
  sc.register({ key: ['1', '2', '3', '4', '5', '6', '7'], label: 'Open layer 1–7', run: (e) => app.act.select(+e.key, { focus: true }) });
  sc.register({ key: 'escape', label: 'Close the open layer card', when: () => app.state.selected != null, run: () => app.act.select(null) });
  sc.register({ key: 'home', label: 'Jump to the start', run: () => app.tx.reset() });
  sc.register({ key: 'end', label: 'Jump to the end', run: () => app.act.seek(app.tx.last) });
  sc.register({ key: 'r', label: 'Reset the trace', run: app.act.reset });
  sc.register({ key: 's', label: 'Switch scenario (HTTPS / DNS)', run: app.act.cycleScenario });
  sc.register({ key: 'f', label: 'Cycle playback speed', run: app.act.cycleSpeed });

  /* ---------- go ---------- */
  app.loadScenario(app.state.scenario);
  M.app = { tx: app.tx, stack: app.stack, topo: app.topo, nest: app.nest, insp: app.insp, state: app.state, act: app.act, get steps() { return app.steps; } };
});
