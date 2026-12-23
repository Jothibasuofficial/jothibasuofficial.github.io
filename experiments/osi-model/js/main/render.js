/** Drawing one moment of the trace. */
JB.module('pg.osiModel.main.render', (JB) => (app) => {
  const { replay } = JB.dom;
  const M = JB.pg.osiModel;
  const { copy, timeline } = M;
  const fmt = JB.math.formatNumber;
  Object.assign(app, { idle, frame });

  /* ---------- rendering ---------- */
  const DECAP_SIDE = app.DECAP_SIDE = { decap: 1, process: 1, deliver: 1, render: 1 };
  app.LOG_TONE = { input: 'info', encap: 'info', transit: 'warn', return: 'warn' };

  function idle() {
    app.state.active = null;
    app.topo.render(null, 0);
    app.nest.render(null);
    app.insp.setConsole(copy.console.idle);
    app.insp.setWire(null);
    app.stack.highlight(null, null, null);
    setFlight(null, null);
    setBits(null);
    app.syncTransport();
    app.showInspector();
  }

  function frame(step, t) {
    app.topo.render(step, t);
    const pdu = timeline.pduAt(step, t);
    const per = step.frames ? step.duration / step.frames.length : 450;
    app.nest.render(pdu, { animate: !app.state.instant, duration: per / app.tx.speed });
    app.insp.setWire(pdu);
    setFlight(step, pdu);
    setBits(pdu && pdu.has(1) ? pdu : null);
    const L = timeline.layerAt(step, t);
    if (L !== app.state.active) {
      app.state.active = L;
      app.stack.highlight(L, DECAP_SIDE[step.phase] ? 'decap' : 'encap', timeline.directionOf(step));
      if (L && app.state.follow && app.tx.running && !app.state.selected) app.stack.select(L, { noScroll: false });
    }
    app.showInspector();
  }

  function setFlight(step, pdu) {
    const name = !pdu ? 'Nothing yet' : (step.phase === 'transit' || step.phase === 'return') ? 'Light pulses' : pdu.depth ? pdu.name : (step.response ? app.state.scenario.response.tag : 'Data');
    if (app.ui.flightName.textContent !== name) { app.ui.flightName.textContent = name; replay(app.ui.flightName, 'osi-bump'); }
    app.ui.flightBytes.textContent = pdu ? fmt(pdu.wireBytes) + ' B' : '0 B';
  }

  function setBits(pdu) {
    const text = pdu ? M.Pdu.PREAMBLE + ' ' + M.Pdu.bits(pdu.size, 96) : 'idle';
    if (app.ui.bitsText.textContent !== text) app.ui.bitsText.textContent = text;
    app.ui.bits.classList.toggle('is-live', !!pdu);
  }
});
