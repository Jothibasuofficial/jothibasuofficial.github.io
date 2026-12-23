/** What the visitor can do. */
JB.module('pg.osiModel.main.actions', (JB) => (app) => {
  const M = JB.pg.osiModel;
  const { scenarios, copy } = M;

  /* ---------- actions ---------- */
  const act = app.act = {
    toggle() { const wasIdle = app.tx.state === 'idle' || app.tx.state === 'done'; app.tx.toggle(); if (wasIdle && app.tx.running) { if (app.tx.index === 0) app.insp.log('— new ' + app.state.scenario.short + ' trace —', 'info', 0); } },
    next() { if (!app.tx.next()) JB.toast('Already at the last step', { icon: 'fa-flag-checkered' }); },
    prev() { app.tx.prev(); },
    reset() { if (app.tx.state === 'idle') return; app.tx.reset(); JB.toast('Trace reset', { icon: 'fa-rotate-left' }); },
    seek(i) { app.tx.seek(i); },
    scenario(id) {
      const s = scenarios.byId(id);
      if (!s || s === app.state.scenario) return;
      app.loadScenario(s);
      app.scenarioSeg.set(s.id);
      app.store.set('scenario', s.id);
      app.insp.log('Scenario → ' + s.name, 'info', 0);
      JB.toast('Scenario: ' + s.name, { icon: s.icon });
    },
    cycleScenario() { const ids = scenarios.ids; act.scenario(ids[(ids.indexOf(app.state.scenario.id) + 1) % ids.length]); },
    speed(v) {
      app.tx.setSpeed(v);
      app.speedSeg.set(v);
      app.store.set('speed', v);
      JB.toast('Speed ' + v + '×', { icon: 'fa-gauge-high' });
    },
    cycleSpeed() { const sp = copy.speeds; act.speed(sp[(sp.indexOf(app.tx.speed) + 1) % sp.length]); },
    /** Open a layer card (user intent: pins the inspector to that layer). */
    select(n, opts) {
      if (n != null && (n < 1 || n > 7)) return;
      app.state.selected = n;
      app.stack.select(n);
      if (opts && opts.focus && n) app.stack.focus(n);
      app.showInspector();
    },
    step(dir) { const cur = app.state.selected || app.state.shownLayer || 7; act.select(Math.max(1, Math.min(7, cur + dir)), { focus: true }); },
    async lookupIp() {
      const btn = app.ui.ip;
      if (btn.disabled) return;
      btn.disabled = true;
      btn.classList.add('is-busy');
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => ctrl && ctrl.abort(), copy.ipLookup.timeout);
      try {
        const r = await fetch(copy.ipLookup.url, { signal: ctrl && ctrl.signal, cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const data = await r.json();
        if (!data || typeof data.ip !== 'string' || !/^[0-9a-f.:]{3,45}$/i.test(data.ip)) throw new Error('Unexpected response');
        app.topo.setClientIp(data.ip);
        JB.toast('Public IP ' + data.ip + ': what servers see after NAT', { type: 'success' });
      } catch (err) {
        app.topo.setClientIp(copy.ipLookup.fallback);
        JB.toast('Could not reach the IP service; showing localhost', { type: 'error' });
      } finally {
        clearTimeout(timer);
        btn.disabled = false;
        btn.classList.remove('is-busy');
      }
    },
  };
});
