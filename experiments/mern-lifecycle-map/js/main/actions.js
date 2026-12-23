/** What the visitor can do. */
JB.module('pg.mernLifecycleMap.main.actions', (JB) => (app) => {
  const ns = JB.pg.mernLifecycleMap;

  app.startClock = () => {
    if (app.stopTick) return;
    app.last = 0;
    app.stopTick = JB.core.ticker.add((dt, now) => {
      const ms = app.last ? Math.min(1000, now - app.last) : dt * 1000;
      app.last = now;
      app.engine.advance(ms);
    });
  };
  app.stopClock = () => { if (app.stopTick) { app.stopTick(); app.stopTick = null; } };

  /* ---------- intents ---------- */
  app.actions = {
    toggle: () => app.engine.toggle(),
    forward: () => app.engine.stepForward(),
    back: () => app.engine.stepBack(),
    restart: () => { app.engine.reset(); JB.toast('Back to standby', { icon: 'fa-rotate-left', duration: 1400 }); },
    end: () => app.engine.end(),
    start: () => app.engine.seekStep(-1),
    scenario: (id) => {
      if (id === app.engine.scenario.id) return;
      app.engine.load(id);
      JB.toast('Scenario: ' + app.engine.scenario.name, { icon: app.engine.scenario.icon });
    },
    speed: (x) => { app.engine.setSpeed(x); app.store.set('speed', x); },
    cycleSpeed: () => { app.engine.cycleSpeed(); app.store.set('speed', app.engine.speed); JB.toast('Speed ' + app.engine.speed + '×', { icon: 'fa-gauge-high', duration: 1200 }); },
    autoPause: (on) => {
      app.engine.setAutoPause(on);
      app.store.set('autoPause', app.engine.autoPause);
      JB.toast(app.engine.autoPause ? 'Pausing after every step' : 'Continuous playback', { icon: app.engine.autoPause ? 'fa-shoe-prints' : 'fa-forward', duration: 1400 });
    },
    node: (id) => {
      const i = app.engine.firstStepAt(id);
      if (i < 0) return;
      app.engine.seekStep(i);
      JB.toast('Jumped to ' + ns.nodes.NODES[id].label, { icon: 'fa-location-crosshairs', duration: 1400 });
    },
  };
});
