/** Inspector, transport and scenario. */
JB.module('pg.osiModel.main.panels', (JB) => (app) => {
  const M = JB.pg.osiModel;
  const { layers, copy, timeline } = M;
  Object.assign(app, { loadScenario, showInspector, syncTransport });

  /* ---------- scenario ---------- */
  function loadScenario(s) {
    app.state.scenario = s;
    app.steps = timeline.build(s, layers, copy);
    app.starts = app.steps.reduce((acc, st, i) => { acc.push(i ? acc[i - 1] + app.steps[i - 1].duration : 0); return acc; }, []);
    app.refs = { request: M.Pdu.encapsulate(s, false)[6], response: M.Pdu.encapsulate(s, true)[6] };
    app.topo.setScenario(s);
    app.stack.setScenario(s);
    app.tx.load(app.steps);
    app.ui.scrub.max = String(app.steps.length - 1);
    app.idle();
  }

  /** Header inspector shows the layer the user opened, else the active layer, else L7. */
  function showInspector() {
    const n = app.state.selected || app.state.active || 7;
    const step = app.tx.step;
    const pdu = step ? timeline.pduAt(step, app.tx.t) : null;
    let level, status;
    if (pdu && pdu.has(n)) { level = pdu.level(n); status = 'present'; }
    else {
      level = (step && step.response ? app.refs.response : app.refs.request).level(n);
      status = step && (app.DECAP_SIDE[step.phase] || step.phase === 'deliver') ? 'stripped' : 'pending';
    }
    app.insp.showLevel(n, level, status);
    app.nest.select(n);
    app.state.shownLayer = n;
  }

  function syncTransport() {
    const s = app.tx.state, i = app.tx.index;
    const label = { idle: ['fa-play', 'Send request'], playing: ['fa-pause', 'Pause'], stepping: ['fa-pause', 'Pause'], paused: ['fa-play', 'Resume'], done: ['fa-rotate-right', 'Replay'] }[s];
    app.ui.play.innerHTML = '<i class="fa-solid ' + label[0] + '" aria-hidden="true"></i><span>' + label[1] + '</span>';
    app.ui.play.setAttribute('aria-pressed', String(app.tx.running));
    app.ui.status.dataset.state = s;
    app.ui.status.lastChild.textContent = s === 'done' && app.state.scenario.response.tag ? copy.status.done + ' · ' + app.state.scenario.response.tag : copy.status[s];
    app.ui.prev.disabled = i < 0;
    app.ui.next.disabled = i >= app.tx.last;
    app.ui.scrub.value = String(i);
    app.ui.scrub.style.setProperty('--fill', ((i + 1) / app.steps.length * 100).toFixed(1) + '%');
    const st = app.tx.step;
    app.ui.scrub.setAttribute('aria-valuetext', st ? 'Step ' + (i + 1) + ' of ' + app.steps.length + ': ' + st.label : 'Not started');
    app.ui.count.textContent = JB.math.pad(i + 1) + '/' + JB.math.pad(app.steps.length);
    app.ui.label.textContent = st ? st.label : 'Ready. Press Send request or Space.';
    app.ui.stage.classList.toggle('is-running', app.tx.running);
    document.body.classList.toggle('osi-running', app.tx.running);
  }
});
