/** Time for the animation. */
JB.module('pg.osiModel.main.clock', (JB) => (app) => {
  Object.assign(app, { startClock, stopClock });

  function pump() {
    const now = performance.now();
    if (document.hidden) { app.lastT = now; return; }
    const dt = app.lastT ? Math.min(250, now - app.lastT) : 0;
    app.lastT = now;
    if (dt > 0) app.tx.tick(dt);
  }
  function startClock() {
    app.lastT = performance.now();
    app.stopTick = JB.core.ticker.add(pump);
    app.beat = setInterval(() => { if (performance.now() - app.lastT > 90) pump(); }, 100);
  }
  function stopClock() { app.stopTick(); app.stopTick = null; clearInterval(app.beat); app.lastT = 0; }
});
