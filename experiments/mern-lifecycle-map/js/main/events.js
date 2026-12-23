/** Wiring engine, views and controls. */
JB.module('pg.mernLifecycleMap.main.events', (JB) => (app) => {
  document.addEventListener('visibilitychange', () => { app.last = 0; });
  app.engine.on('load', app.loadScenario);
  app.engine.on('change', app.render);
  app.engine.on('play', app.startClock);
  app.engine.on('pause', (p) => { app.stopClock(); if (p.auto) JB.toast('Paused after: ' + app.engine.world().step.title, { icon: 'fa-pause', duration: 1500 }); });
  app.engine.on('step', (e) => { if (e.playing && e.direction > 0) app.map.effect(e.step); });
  app.engine.on('complete', (w) => {
    app.stopClock();
    const ok = w.outcome !== 'error';
    JB.toast(ok ? 'Round trip complete · ' + w.http.status + ' ' + w.http.statusText : 'Handled failure · ' + w.http.status + ' ' + w.http.statusText, { type: ok ? 'success' : 'error' });
  });

  app.transport.on('play', app.actions.toggle);
  app.transport.on('forward', app.actions.forward);
  app.transport.on('back', app.actions.back);
  app.transport.on('restart', app.actions.restart);
  app.transport.on('scrubstart', () => app.engine.pause());
  app.transport.on('seek', (t) => app.engine.seek(t));
  app.transport.on('speed', app.actions.speed);
  app.transport.on('autopause', app.actions.autoPause);
  app.picker.on('select', app.actions.scenario);
  app.steps.on('select', (i) => app.engine.seekStep(i));
  app.map.on('node', app.actions.node);
});
