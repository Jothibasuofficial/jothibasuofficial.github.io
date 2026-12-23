/** Keyboard shortcuts and the first picture. */
JB.module('pg.mernLifecycleMap.main.shortcuts', (JB) => (app) => {
  const ns = JB.pg.mernLifecycleMap;
  const scenarios = ns.scenarios;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', label: 'Run / pause / replay', run: app.actions.toggle });
  sc.register({ key: 'arrowright', label: 'Step forward', run: app.actions.forward });
  sc.register({ key: 'arrowleft', label: 'Step back', run: app.actions.back });
  sc.register({ key: 'home', label: 'Jump to standby', run: app.actions.start });
  sc.register({ key: 'end', label: 'Jump to the end', run: app.actions.end });
  sc.register({ key: 'r', label: 'Restart', run: app.actions.restart });
  sc.register({ key: 's', label: 'Cycle speed (0.5× → 4×)', run: app.actions.cycleSpeed });
  sc.register({ key: 'p', label: 'Toggle pause at each step', run: () => app.actions.autoPause(!app.engine.autoPause) });
  scenarios.forEach((s, i) => sc.register({ key: String(i + 1), label: 'Scenario: ' + s.name, run: () => app.actions.scenario(s.id) }));

  /* ---------- go ---------- */
  app.loadScenario(app.engine.scenario);
  app.render();
  ns.app = { engine: app.engine, map: app.map, transport: app.transport, steps: app.steps, actions: app.actions, reduced: app.reduced, render: app.render };
});
