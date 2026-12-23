/** What the operator can do. */
JB.module('pg.devopsTycoon.main.actions', (JB) => (app) => {
  const { qs, replay } = JB.dom;
  Object.assign(app, { start, restart, primary, chooseScenario, select, command });

  /* ---------- actions ---------- */
  function start() {
    if (app.sim.phase === 'briefing') { app.sim.start(); app.layers.hideAll(); JB.toast('Command center online', { type: 'success', icon: 'fa-satellite-dish' }); }
  }
  function restart(toBriefing) {
    app.sim.reset(app.sim.scenario.id, app.newSeed());
    if (toBriefing) { app.layers.showBriefing(); return; }
    app.sim.start();
    app.layers.hideAll();
    JB.toast('Matrix rebooted', { type: 'info', icon: 'fa-power-off' });
  }
  function primary() {
    if (app.sim.phase === 'briefing') start();
    else if (app.sim.ended) restart(false);
    else if (app.sim.togglePause()) JB.toast(app.sim.phase === 'paused' ? 'Paused' : 'Resumed', { icon: app.sim.phase === 'paused' ? 'fa-pause' : 'fa-play', duration: 1200 });
  }
  function chooseScenario(id) {
    if (app.sim.phase !== 'briefing' || id === app.sim.scenario.id) { app.layers.selectScenario(app.sim.scenario.id); return; }
    app.store.set('scenario', id);
    app.sim.reset(id, app.newSeed());
    app.layers.selectScenario(id);
  }
  function select(id) {
    app.sim.select(id);
  }
  function command(id) {
    const r = app.sim.run(id);
    if (r.ok) JB.toast(app.sim.commands.byId[id].label + (r.node ? ' · ' + app.sim.node(r.node).region.short : ''), { type: 'success', icon: app.sim.commands.byId[id].icon, duration: 1600 });
    else {
      JB.toast(r.message, { type: 'error' });
      if (r.reason === 'target') replay(qs('.dt-nodes-panel'), 'dt-need');
    }
    return r;
  }
});
