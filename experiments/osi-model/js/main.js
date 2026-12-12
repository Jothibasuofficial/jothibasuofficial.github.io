/**
 * OSI Model Explorer: composition root.
 * Wires the pure core (timeline + Transmission state machine) to the views
 * (LayerStack, Topology, PduView, Inspector, SegControl), owns persistence,
 * keyboard shortcuts and toasts. No simulation logic lives here.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const { qs, replay } = JB.dom;
    const M = JB.pg.osiModel;
    const { layers, scenarios, copy, timeline, Transmission } = M;
    const store = new JB.core.Store('jb.osi-model');
    const fmt = JB.math.formatNumber;

    /* ---------- state ---------- */
    const urlScenario = new URLSearchParams(location.search).get('scenario');
    const state = {
      scenario: scenarios.byId(urlScenario) || scenarios.byId(store.get('scenario')) || scenarios.byId(scenarios.DEFAULT),
      speed: copy.speeds.includes(store.get('speed')) ? store.get('speed') : 1,
      follow: store.get('follow', true) !== false,
      selected: null,     // layer the user opened (null = follow the trace)
      shownLayer: null,   // layer currently in the header inspector
      active: null,       // layer being processed right now
      instant: false,
    };
    let steps = [], starts = [], refs = {};
    let stopTick = null; // unsubscribe from JB.core.ticker while not running

    /*
     * Simulation clock. Frames come from the shared ticker, but time is measured
     * with performance.now() (capped per tick) instead of the ticker's 50 ms-clamped
     * dt, and a light heartbeat keeps time flowing when rAF is throttled (background
     * targets, low-power mode). Hidden tabs do not advance.
     */
    let lastT = 0, beat = 0;
    function pump() {
      const now = performance.now();
      if (document.hidden) { lastT = now; return; }
      const dt = lastT ? Math.min(250, now - lastT) : 0;
      lastT = now;
      if (dt > 0) tx.tick(dt);
    }
    function startClock() {
      lastT = performance.now();
      stopTick = JB.core.ticker.add(pump);
      beat = setInterval(() => { if (performance.now() - lastT > 90) pump(); }, 100);
    }
    function stopClock() { stopTick(); stopTick = null; clearInterval(beat); lastT = 0; }

    /* ---------- core + views ---------- */
    const tx = new Transmission([], { speed: state.speed });
    const stack = new M.LayerStack(qs('#osi-stack'), { layers }).mount();
    const topo = new M.Topology(qs('#osi-net'), { layers, copy }).mount();
    const nest = new M.PduView(qs('#osi-nest'), { meta: qs('#osi-pdu-meta') }).mount();
    const insp = new M.Inspector(qs('.osi-insp'), { layers }).mount();
    const scenarioSeg = new M.SegControl(qs('#osi-scenario'), { options: scenarios.list.map((s) => ({ value: s.id, label: s.short, icon: s.icon, tip: s.tip })), value: state.scenario.id }).mount();
    const speedSeg = new M.SegControl(qs('#osi-speed'), { options: copy.speeds.map((v) => ({ value: v, label: v + '×' })), value: state.speed }).mount();

    const ui = {
      play: qs('#osi-play'), prev: qs('#osi-prev'), next: qs('#osi-next'), reset: qs('#osi-reset'),
      scrub: qs('#osi-scrub'), count: qs('#osi-step-count'), label: qs('#osi-step-label'),
      status: qs('#osi-status'), follow: qs('#osi-follow'), ip: qs('#osi-ip'),
      bits: qs('#osi-bits'), bitsText: qs('#osi-bits-text'), flightName: qs('#osi-flight-name'), flightBytes: qs('#osi-flight-bytes'),
      stage: qs('#osi-stage'),
    };
    ui.follow.checked = state.follow;

    /* ---------- scenario ---------- */
    function loadScenario(s) {
      state.scenario = s;
      steps = timeline.build(s, layers, copy);
      starts = steps.reduce((acc, st, i) => { acc.push(i ? acc[i - 1] + steps[i - 1].duration : 0); return acc; }, []);
      refs = { request: M.Pdu.encapsulate(s, false)[6], response: M.Pdu.encapsulate(s, true)[6] };
      topo.setScenario(s);
      stack.setScenario(s);
      tx.load(steps);
      ui.scrub.max = String(steps.length - 1);
      idle();
    }

    /* ---------- rendering ---------- */
    const DECAP_SIDE = { decap: 1, process: 1, deliver: 1, render: 1 };
    const LOG_TONE = { input: 'info', encap: 'info', transit: 'warn', return: 'warn' };

    function idle() {
      state.active = null;
      topo.render(null, 0);
      nest.render(null);
      insp.setConsole(copy.console.idle);
      insp.setWire(null);
      stack.highlight(null, null, null);
      setFlight(null, null);
      setBits(null);
      syncTransport();
      showInspector();
    }

    function frame(step, t) {
      topo.render(step, t);
      const pdu = timeline.pduAt(step, t);
      const per = step.frames ? step.duration / step.frames.length : 450;
      nest.render(pdu, { animate: !state.instant, duration: per / tx.speed });
      insp.setWire(pdu);
      setFlight(step, pdu);
      setBits(pdu && pdu.has(1) ? pdu : null);
      const L = timeline.layerAt(step, t);
      if (L !== state.active) {
        state.active = L;
        stack.highlight(L, DECAP_SIDE[step.phase] ? 'decap' : 'encap', timeline.directionOf(step));
        if (L && state.follow && tx.running && !state.selected) stack.select(L, { noScroll: false });
      }
      showInspector();
    }

    function setFlight(step, pdu) {
      const name = !pdu ? 'Nothing yet' : (step.phase === 'transit' || step.phase === 'return') ? 'Light pulses' : pdu.depth ? pdu.name : (step.response ? state.scenario.response.tag : 'Data');
      if (ui.flightName.textContent !== name) { ui.flightName.textContent = name; replay(ui.flightName, 'osi-bump'); }
      ui.flightBytes.textContent = pdu ? fmt(pdu.wireBytes) + ' B' : '0 B';
    }

    function setBits(pdu) {
      const text = pdu ? M.Pdu.PREAMBLE + ' ' + M.Pdu.bits(pdu.size, 96) : 'idle';
      if (ui.bitsText.textContent !== text) ui.bitsText.textContent = text;
      ui.bits.classList.toggle('is-live', !!pdu);
    }

    /** Header inspector shows the layer the user opened, else the active layer, else L7. */
    function showInspector() {
      const n = state.selected || state.active || 7;
      const step = tx.step;
      const pdu = step ? timeline.pduAt(step, tx.t) : null;
      let level, status;
      if (pdu && pdu.has(n)) { level = pdu.level(n); status = 'present'; }
      else {
        level = (step && step.response ? refs.response : refs.request).level(n);
        status = step && (DECAP_SIDE[step.phase] || step.phase === 'deliver') ? 'stripped' : 'pending';
      }
      insp.showLevel(n, level, status);
      nest.select(n);
      state.shownLayer = n;
    }

    function syncTransport() {
      const s = tx.state, i = tx.index;
      const label = { idle: ['fa-play', 'Send request'], playing: ['fa-pause', 'Pause'], stepping: ['fa-pause', 'Pause'], paused: ['fa-play', 'Resume'], done: ['fa-rotate-right', 'Replay'] }[s];
      ui.play.innerHTML = '<i class="fa-solid ' + label[0] + '" aria-hidden="true"></i><span>' + label[1] + '</span>';
      ui.play.setAttribute('aria-pressed', String(tx.running));
      ui.status.dataset.state = s;
      ui.status.lastChild.textContent = s === 'done' && state.scenario.response.tag ? copy.status.done + ' · ' + state.scenario.response.tag : copy.status[s];
      ui.prev.disabled = i < 0;
      ui.next.disabled = i >= tx.last;
      ui.scrub.value = String(i);
      ui.scrub.style.setProperty('--fill', ((i + 1) / steps.length * 100).toFixed(1) + '%');
      const st = tx.step;
      ui.scrub.setAttribute('aria-valuetext', st ? 'Step ' + (i + 1) + ' of ' + steps.length + ': ' + st.label : 'Not started');
      ui.count.textContent = JB.math.pad(i + 1) + '/' + JB.math.pad(steps.length);
      ui.label.textContent = st ? st.label : 'Ready. Press Send request or Space.';
      ui.stage.classList.toggle('is-running', tx.running);
      document.body.classList.toggle('osi-running', tx.running);
    }

    /* ---------- core events ---------- */
    tx.on('step', (e) => {
      state.instant = e.instant;
      topo.onStep(e.step, { instant: e.instant, speed: tx.speed });
      const st = e.step;
      insp.setConsole(st.console, st.console.tone === 'layer' ? 'l' + st.layer : st.console.tone);
      if (!e.instant && e.direction > 0) insp.log(st.log, LOG_TONE[st.phase] || 'ok', starts[e.index]);
      syncTransport();
    });
    tx.on('progress', (e) => { if (e.step) frame(e.step, e.t); state.instant = false; });
    tx.on('state', (e) => {
      syncTransport();
      if (e.state === 'paused') topo.pause();
      if (e.state === 'playing' || e.state === 'stepping') topo.resume();
      if (tx.running && !stopTick) startClock();
      if (!tx.running && stopTick) stopClock();
    });
    tx.on('done', () => {
      const res = refs.response;
      JB.toast(state.scenario.response.tag + ' · round trip ' + (tx.total / 1000).toFixed(1) + ' s simulated · ' + fmt(res.wireBytes) + ' B frame back', { type: 'success' });
    });
    tx.on('reset', () => idle());

    /* ---------- actions ---------- */
    const act = {
      toggle() { const wasIdle = tx.state === 'idle' || tx.state === 'done'; tx.toggle(); if (wasIdle && tx.running) { if (tx.index === 0) insp.log('— new ' + state.scenario.short + ' trace —', 'info', 0); } },
      next() { if (!tx.next()) JB.toast('Already at the last step', { icon: 'fa-flag-checkered' }); },
      prev() { tx.prev(); },
      reset() { if (tx.state === 'idle') return; tx.reset(); JB.toast('Trace reset', { icon: 'fa-rotate-left' }); },
      seek(i) { tx.seek(i); },
      scenario(id) {
        const s = scenarios.byId(id);
        if (!s || s === state.scenario) return;
        loadScenario(s);
        scenarioSeg.set(s.id);
        store.set('scenario', s.id);
        insp.log('Scenario → ' + s.name, 'info', 0);
        JB.toast('Scenario: ' + s.name, { icon: s.icon });
      },
      cycleScenario() { const ids = scenarios.ids; act.scenario(ids[(ids.indexOf(state.scenario.id) + 1) % ids.length]); },
      speed(v) {
        tx.setSpeed(v);
        speedSeg.set(v);
        store.set('speed', v);
        JB.toast('Speed ' + v + '×', { icon: 'fa-gauge-high' });
      },
      cycleSpeed() { const sp = copy.speeds; act.speed(sp[(sp.indexOf(tx.speed) + 1) % sp.length]); },
      /** Open a layer card (user intent: pins the inspector to that layer). */
      select(n, opts) {
        if (n != null && (n < 1 || n > 7)) return;
        state.selected = n;
        stack.select(n);
        if (opts && opts.focus && n) stack.focus(n);
        showInspector();
      },
      step(dir) { const cur = state.selected || state.shownLayer || 7; act.select(Math.max(1, Math.min(7, cur + dir)), { focus: true }); },
      async lookupIp() {
        const btn = ui.ip;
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
          topo.setClientIp(data.ip);
          JB.toast('Public IP ' + data.ip + ': what servers see after NAT', { type: 'success' });
        } catch (err) {
          topo.setClientIp(copy.ipLookup.fallback);
          JB.toast('Could not reach the IP service; showing localhost', { type: 'error' });
        } finally {
          clearTimeout(timer);
          btn.disabled = false;
          btn.classList.remove('is-busy');
        }
      },
    };

    /* ---------- inputs ---------- */
    ui.play.addEventListener('click', act.toggle);
    ui.prev.addEventListener('click', act.prev);
    ui.next.addEventListener('click', act.next);
    ui.reset.addEventListener('click', act.reset);
    ui.scrub.addEventListener('input', () => act.seek(+ui.scrub.value));
    ui.follow.addEventListener('change', () => { state.follow = ui.follow.checked; store.set('follow', state.follow); JB.toast(state.follow ? 'Following the active layer' : 'Follow off', { icon: 'fa-location-arrow' }); });
    ui.ip.addEventListener('click', act.lookupIp);
    scenarioSeg.on('change', act.scenario);
    speedSeg.on('change', act.speed);
    stack.on('select', (n) => { state.selected = n; showInspector(); });
    topo.on('select', (n) => act.select(n));
    nest.on('select', (n) => act.select(n));

    /* ---------- shortcuts (README documents them) ---------- */
    const sc = JB.shortcuts;
    sc.register({ key: 'space', label: 'Send request / pause / resume', run: act.toggle });
    sc.register({ key: 'arrowright', label: 'Step forward', run: act.next });
    sc.register({ key: 'arrowleft', label: 'Step back', run: act.prev });
    sc.register({ key: 'arrowup', label: 'Previous layer (towards L7)', run: () => act.step(1) });
    sc.register({ key: 'arrowdown', label: 'Next layer (towards L1)', run: () => act.step(-1) });
    sc.register({ key: ['1', '2', '3', '4', '5', '6', '7'], label: 'Open layer 1–7', run: (e) => act.select(+e.key, { focus: true }) });
    sc.register({ key: 'escape', label: 'Close the open layer card', when: () => state.selected != null, run: () => act.select(null) });
    sc.register({ key: 'home', label: 'Jump to the start', run: () => tx.reset() });
    sc.register({ key: 'end', label: 'Jump to the end', run: () => act.seek(tx.last) });
    sc.register({ key: 'r', label: 'Reset the trace', run: act.reset });
    sc.register({ key: 's', label: 'Switch scenario (HTTPS / DNS)', run: act.cycleScenario });
    sc.register({ key: 'f', label: 'Cycle playback speed', run: act.cycleSpeed });

    /* ---------- go ---------- */
    loadScenario(state.scenario);
    M.app = { tx, stack, topo, nest, insp, state, act, get steps() { return steps; } };
  });
})(globalThis.JB);
