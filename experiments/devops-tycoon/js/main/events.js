/** Wiring simulation, views and buttons. */
JB.module('pg.devopsTycoon.main.events', (JB) => (app) => {
  const { qs, replay } = JB.dom;

  app.sim.on('phase', app.paintPhase);
  app.sim.on('reset', () => { app.paintPhase(); app.paintTarget(); });
  app.sim.on('target', app.paintTarget);
  app.sim.on('hint', () => JB.toast('New orders from HQ', { icon: 'fa-headset', duration: 1800 }));
  app.sim.on('end', (res) => {
    const rank = app.board.add({ uptime: res.uptime, scenario: res.scenario, won: res.won, date: new Date().toLocaleDateString() });
    app.showBest();
    replay(app.best, 'dt-pop');
    app.layers.showResult(res, rank);
    JB.toast(res.won ? 'System stable' : 'Critical failure', { type: res.won ? 'success' : 'error' });
    app.layers.lastRank = rank;
  });

  /* ---------- page -> engine ---------- */
  app.runBtn.addEventListener('click', app.primary);
  app.restartBtn.addEventListener('click', () => app.restart(false));
  qs('#btn-board').addEventListener('click', () => app.dialog.open());
  qs('#log-clear').addEventListener('click', () => app.log.clear());
  app.nodes.on('select', app.select);
  app.deck.on('run', app.command);
  app.layers.on('scenario', app.chooseScenario);
  app.layers.on('start', app.start);
  app.layers.on('reboot', () => app.restart(false));
  app.layers.on('scenarios', () => app.restart(true));
  app.layers.on('board', () => app.dialog.open(app.layers.lastRank));

  /* ---------- loop ---------- */
  JB.core.ticker.add((dt) => {
    app.sim.tick(dt);
    app.hud.sync(false, dt);
    app.nodes.frame(dt);
    app.chart.frame(dt);
    app.deck.frame();
    app.comms.frame(dt);
  });
  app.free = () => !app.dialog.isOpen;
});
