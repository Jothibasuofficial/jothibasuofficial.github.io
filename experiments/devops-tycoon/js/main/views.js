/** The simulation and its views. */
JB.module('pg.devopsTycoon.main.views', (JB) => (app) => {
  const NS = JB.pg.devopsTycoon;
  const { qs } = JB.dom;

  const store = app.store = new JB.core.Store('jb.devops-tycoon');
  const newSeed = app.newSeed = () => ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);

  /* ---------- state ---------- */
  const saved = store.get('scenario', 'surge');
  const sim = app.sim = new NS.Simulation({ seed: newSeed(), scenario: NS.scenarios.byId(saved) ? saved : 'surge' });
  const board = app.board = new NS.Leaderboard(store, { legacy: new JB.core.Store('') });

  /* ---------- views ---------- */
  const main = app.main = qs('#main');
  app.hud = new NS.Hud(main, { sim }).mount();
  app.nodes = new NS.NodeGrid(qs('#nodes'), { sim }).mount();
  app.chart = new NS.TrafficChart(qs('#traffic-chart'), { sim }).mount();
  app.deck = new NS.CommandDeck(qs('#commands'), { sim }).mount();
  app.log = new NS.OpsLog(qs('#console-output'), { sim }).mount();
  app.comms = new NS.CommsBar(qs('#comms'), { sim, advise: NS.advise }).mount();
  app.layers = new NS.Layers(qs('#workspace'), { sim }).mount();
  app.dialog = new NS.LeaderboardDialog(qs('#leaderboard-modal'), { board, scenarios: sim.scenarios }).mount();

  app.runBtn = qs('#btn-run');
  app.restartBtn = qs('#btn-restart');
  app.targetLabel = qs('#target-label');
  app.modeHint = qs('#command-mode-hint');
  app.chartState = qs('#chart-state');
  app.best = qs('#best-uptime-display');
});
