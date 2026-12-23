/** Wiring trace, views and buttons. */
JB.module('pg.osiModel.main.events', (JB) => (app) => {
  const fmt = JB.math.formatNumber;

  /* ---------- core events ---------- */
  app.tx.on('step', (e) => {
    app.state.instant = e.instant;
    app.topo.onStep(e.step, { instant: e.instant, speed: app.tx.speed });
    const st = e.step;
    app.insp.setConsole(st.console, st.console.tone === 'layer' ? 'l' + st.layer : st.console.tone);
    if (!e.instant && e.direction > 0) app.insp.log(st.log, app.LOG_TONE[st.phase] || 'ok', app.starts[e.index]);
    app.syncTransport();
  });
  app.tx.on('progress', (e) => { if (e.step) app.frame(e.step, e.t); app.state.instant = false; });
  app.tx.on('state', (e) => {
    app.syncTransport();
    if (e.state === 'paused') app.topo.pause();
    if (e.state === 'playing' || e.state === 'stepping') app.topo.resume();
    if (app.tx.running && !app.stopTick) app.startClock();
    if (!app.tx.running && app.stopTick) app.stopClock();
  });
  app.tx.on('done', () => {
    const res = app.refs.response;
    JB.toast(app.state.scenario.response.tag + ' · round trip ' + (app.tx.total / 1000).toFixed(1) + ' s simulated · ' + fmt(res.wireBytes) + ' B frame back', { type: 'success' });
  });
  app.tx.on('reset', () => app.idle());

  /* ---------- inputs ---------- */
  app.ui.play.addEventListener('click', app.act.toggle);
  app.ui.prev.addEventListener('click', app.act.prev);
  app.ui.next.addEventListener('click', app.act.next);
  app.ui.reset.addEventListener('click', app.act.reset);
  app.ui.scrub.addEventListener('input', () => app.act.seek(+app.ui.scrub.value));
  app.ui.follow.addEventListener('change', () => { app.state.follow = app.ui.follow.checked; app.store.set('follow', app.state.follow); JB.toast(app.state.follow ? 'Following the active layer' : 'Follow off', { icon: 'fa-location-arrow' }); });
  app.ui.ip.addEventListener('click', app.act.lookupIp);
  app.scenarioSeg.on('change', app.act.scenario);
  app.speedSeg.on('change', app.act.speed);
  app.stack.on('select', (n) => { app.state.selected = n; app.showInspector(); });
  app.topo.on('select', (n) => app.act.select(n));
  app.nest.on('select', (n) => app.act.select(n));
});
