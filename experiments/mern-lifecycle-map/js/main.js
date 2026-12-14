/**
 * MERN Lifecycle Map: composition root.
 * Wires the pure Lifecycle engine (core) to the views (ui), the shared ticker,
 * persistence, the URL and keyboard shortcuts. No simulation logic lives here.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const { qs } = JB.dom;
    const ns = JB.pg.mernLifecycleMap;
    const P = ns.panels;
    const scenarios = ns.scenarios;
    const store = new JB.core.Store('jb.mern-lifecycle-map');
    const reduced = JB.dom.prefersReducedMotion();

    /* ---------- state ---------- */
    const fromUrl = new URLSearchParams(location.search).get('scenario');
    const engine = new ns.Lifecycle(scenarios, {
      scenario: scenarios.byId(fromUrl) ? fromUrl : store.get('scenario', 'register'),
      speed: store.get('speed', 1),
      autoPause: store.get('autoPause', false),
    });

    /* ---------- views ---------- */
    const map = new ns.MapView(qs('#stage'), { reduced }).mount();
    const picker = new P.ScenarioPicker(qs('#scenarios'), { scenarios }).mount();
    const code = new P.CodePanel(qs('#code'), { reduced, fileEl: qs('#code-file') }).mount();
    const logs = new P.LogPanel(qs('#log'), { boot: ns.copy.bootLogs, metaEl: qs('#log-meta') }).mount();
    const insight = new P.InsightPanel(qs('#insight')).mount();
    const payload = new P.PayloadPanel(qs('#payload'), { labelEl: qs('#payload-label') }).mount();
    const hud = new P.Hud(qs('#stage .mlm-hud')).mount();
    const steps = new ns.StepList(qs('#steps'), { reduced, metaEl: qs('#steps-meta') }).mount();
    const transport = new ns.Transport(qs('#transport'), { speeds: ns.Lifecycle.SPEEDS }).mount();

    /* ---------- render ---------- */
    function render() {
      const sc = engine.scenario;
      const st = engine.state();
      // Reduced motion: show each step's settled result instead of in-between frames.
      const w = reduced ? engine.settledWorld() : engine.world();
      map.render(w);
      hud.render(w, sc, st);
      insight.render(w, sc, st.status);
      payload.render(w, sc.id + ':' + w.index);
      code.highlight(w.step && w.step.code ? w.step.code : null);
      logs.render(w.logs, sc.id);
      steps.render(w);
      transport.render(st);
      document.body.dataset.status = st.status;
    }

    function loadScenario(sc) {
      picker.render(sc.id);
      map.setScenario(sc);
      code.setCode(sc);
      steps.setScenario(sc);
      transport.setScenario(sc, engine.tl);
      const url = new URL(location.href);
      url.searchParams.set('scenario', sc.id);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
      store.set('scenario', sc.id);
    }

    /* ---------- playback clock (shared ticker, only while playing) ---------- */
    // Uses real elapsed time (capped) rather than the ticker's clamped dt, so a slow
    // device still plays at the right speed instead of in slow motion.
    let stopTick = null, last = 0;
    const startClock = () => {
      if (stopTick) return;
      last = 0;
      stopTick = JB.core.ticker.add((dt, now) => {
        const ms = last ? Math.min(1000, now - last) : dt * 1000;
        last = now;
        engine.advance(ms);
      });
    };
    const stopClock = () => { if (stopTick) { stopTick(); stopTick = null; } };

    document.addEventListener('visibilitychange', () => { last = 0; });
    engine.on('load', loadScenario);
    engine.on('change', render);
    engine.on('play', startClock);
    engine.on('pause', (p) => { stopClock(); if (p.auto) JB.toast('Paused after: ' + engine.world().step.title, { icon: 'fa-pause', duration: 1500 }); });
    engine.on('step', (e) => { if (e.playing && e.direction > 0) map.effect(e.step); });
    engine.on('complete', (w) => {
      stopClock();
      const ok = w.outcome !== 'error';
      JB.toast(ok ? 'Round trip complete · ' + w.http.status + ' ' + w.http.statusText : 'Handled failure · ' + w.http.status + ' ' + w.http.statusText, { type: ok ? 'success' : 'error' });
    });

    /* ---------- intents ---------- */
    const actions = {
      toggle: () => engine.toggle(),
      forward: () => engine.stepForward(),
      back: () => engine.stepBack(),
      restart: () => { engine.reset(); JB.toast('Back to standby', { icon: 'fa-rotate-left', duration: 1400 }); },
      end: () => engine.end(),
      start: () => engine.seekStep(-1),
      scenario: (id) => {
        if (id === engine.scenario.id) return;
        engine.load(id);
        JB.toast('Scenario: ' + engine.scenario.name, { icon: engine.scenario.icon });
      },
      speed: (x) => { engine.setSpeed(x); store.set('speed', x); },
      cycleSpeed: () => { engine.cycleSpeed(); store.set('speed', engine.speed); JB.toast('Speed ' + engine.speed + '×', { icon: 'fa-gauge-high', duration: 1200 }); },
      autoPause: (on) => {
        engine.setAutoPause(on);
        store.set('autoPause', engine.autoPause);
        JB.toast(engine.autoPause ? 'Pausing after every step' : 'Continuous playback', { icon: engine.autoPause ? 'fa-shoe-prints' : 'fa-forward', duration: 1400 });
      },
      node: (id) => {
        const i = engine.firstStepAt(id);
        if (i < 0) return;
        engine.seekStep(i);
        JB.toast('Jumped to ' + ns.nodes.NODES[id].label, { icon: 'fa-location-crosshairs', duration: 1400 });
      },
    };

    transport.on('play', actions.toggle);
    transport.on('forward', actions.forward);
    transport.on('back', actions.back);
    transport.on('restart', actions.restart);
    transport.on('scrubstart', () => engine.pause());
    transport.on('seek', (t) => engine.seek(t));
    transport.on('speed', actions.speed);
    transport.on('autopause', actions.autoPause);
    picker.on('select', actions.scenario);
    steps.on('select', (i) => engine.seekStep(i));
    map.on('node', actions.node);

    /* ---------- keyboard ---------- */
    const sc = JB.shortcuts;
    sc.register({ key: 'space', label: 'Run / pause / replay', run: actions.toggle });
    sc.register({ key: 'arrowright', label: 'Step forward', run: actions.forward });
    sc.register({ key: 'arrowleft', label: 'Step back', run: actions.back });
    sc.register({ key: 'home', label: 'Jump to standby', run: actions.start });
    sc.register({ key: 'end', label: 'Jump to the end', run: actions.end });
    sc.register({ key: 'r', label: 'Restart', run: actions.restart });
    sc.register({ key: 's', label: 'Cycle speed (0.5× → 4×)', run: actions.cycleSpeed });
    sc.register({ key: 'p', label: 'Toggle pause at each step', run: () => actions.autoPause(!engine.autoPause) });
    scenarios.forEach((s, i) => sc.register({ key: String(i + 1), label: 'Scenario: ' + s.name, run: () => actions.scenario(s.id) }));

    /* ---------- go ---------- */
    loadScenario(engine.scenario);
    render();
    ns.app = { engine, map, transport, steps, actions, reduced, render };
  });
})(globalThis.JB);
