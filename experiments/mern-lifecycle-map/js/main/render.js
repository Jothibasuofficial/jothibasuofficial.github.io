/** Drawing the current step. */
JB.module('pg.mernLifecycleMap.main.render', (JB) => (app) => {
  Object.assign(app, { render, loadScenario });

  /* ---------- render ---------- */
  function render() {
    const sc = app.engine.scenario;
    const st = app.engine.state();
    // Reduced motion: show each step's settled result instead of in-between frames.
    const w = app.reduced ? app.engine.settledWorld() : app.engine.world();
    app.map.render(w);
    app.hud.render(w, sc, st);
    app.insight.render(w, sc, st.status);
    app.payload.render(w, sc.id + ':' + w.index);
    app.code.highlight(w.step && w.step.code ? w.step.code : null);
    app.logs.render(w.logs, sc.id);
    app.steps.render(w);
    app.transport.render(st);
    document.body.dataset.status = st.status;
  }

  function loadScenario(sc) {
    app.picker.render(sc.id);
    app.map.setScenario(sc);
    app.code.setCode(sc);
    app.steps.setScenario(sc);
    app.transport.setScenario(sc, app.engine.tl);
    const url = new URL(location.href);
    url.searchParams.set('scenario', sc.id);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    app.store.set('scenario', sc.id);
  }
});
