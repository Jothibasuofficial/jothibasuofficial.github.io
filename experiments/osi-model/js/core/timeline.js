/**
 * Timeline: turns a scenario into the ordered list of steps of one request/response
 * round trip. Pure data in, pure data out; every step carries the PDU snapshot that
 * exists AFTER it, so any step can be rendered directly (seek, step back, scrub).
 *
 *   input → encap L7..L1 (client) → transit → decap L1..L7 (server)
 *         → process → respond (server L7→L1) → return → deliver (client L1→L7) → render
 *
 * Step shape:
 *   { index, id, phase, node: 'client'|'server'|'link', layer, from, to, duration,
 *     pdu, response, label, log, console: { pdu, status, detail, tone } }
 * `from` / `to` are anchor names the view resolves to coordinates:
 *   'client-app' · 'client-<n>' · 'server-<n>'
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.timeline', function (JB) {
    const Pdu = JB.require('pg.osiModel.Pdu');
    const fmt = (n) => JB.math.formatNumber(n);

    function fill(con, vars) {
      const out = Object.assign({}, con);
      Object.keys(out).forEach((k) => { if (typeof out[k] === 'string') out[k] = out[k].replace(/\{(\w+)\}/g, (m, v) => (vars[v] != null ? vars[v] : m)); });
      return out;
    }

    function wrapLog(l, pdu) {
      if (l.virtual) return 'L' + l.layer + ' · ' + l.name + ': no header bytes';
      if (l.wire) return 'L1 · ' + l.name + ' +' + l.header + ' B → ' + fmt(pdu.wireBytes) + ' B as bits on the wire';
      let s = 'L' + l.layer + ' · ' + l.name + ' +' + l.header + ' B header';
      if (l.trailer) s += ', +' + l.trailer + ' B trailer';
      if (l.padding) s += ', +' + l.padding + ' B padding';
      if (l.segments > 1) s += ' (segment 1 of ' + l.segments + ')';
      return s + ' → ' + fmt(pdu.size) + ' B';
    }

    function unwrapLog(removed, pdu) {
      if (removed.virtual) return 'L' + removed.layer + ' · ' + removed.name + ': nothing to strip';
      if (removed.wire) return 'L1 · bits decoded into a ' + fmt(pdu.size) + ' B frame';
      return 'L' + removed.layer + ' · ' + removed.name + ' removed → ' + fmt(pdu.size) + ' B';
    }

    /**
     * @param scenario  one entry of pg.osiModel.scenarios.list
     * @param layers    pg.osiModel.layers
     * @param copy      pg.osiModel.copy
     */
    function build(scenario, layers, copy) {
      const d = copy.durations;
      const c = copy.console;
      const sc = scenario.copy || {};
      const req = Pdu.encapsulate(scenario, false);
      const reqFull = req[req.length - 1];
      const up = Pdu.decapsulate(reqFull);
      const res = Pdu.encapsulate(scenario, true);
      const resFull = res[res.length - 1];
      const resBare = Pdu.create(scenario.response);
      const vars = { segments: resFull.segments, url: scenario.url };
      const steps = [];
      const push = (s) => steps.push(Object.assign({ index: steps.length, response: false, layer: null }, s));

      push({ id: 'input', phase: 'input', node: 'client', from: 'client-app', to: 'client-app', duration: d.input, pdu: null,
        label: 'Request ' + scenario.url, console: c.input, log: scenario.client.label + ' requests ' + scenario.url + ' (' + scenario.short + ')' });

      req.forEach((p, i) => {
        const n = 7 - i, L = layers.byNum(n);
        push({ id: 'encap-' + n, phase: 'encap', node: 'client', layer: n, from: n === 7 ? 'client-app' : 'client-' + (n + 1), to: 'client-' + n,
          duration: d.encap, pdu: p, label: 'Encapsulate · L' + n + ' ' + L.name,
          console: { pdu: layers.consoleId(n), status: c.encapStatus, detail: L.encap, tone: 'layer' }, log: wrapLog(p.outer, p) });
      });

      push({ id: 'transit', phase: 'transit', node: 'link', from: 'client-1', to: 'server-1', duration: d.transit, pdu: reqFull,
        label: 'On the wire → ' + scenario.server.ip, console: c.transit, log: fmt(reqFull.wireBytes) + ' B cross the fiber as light pulses → ' + scenario.server.ip });

      up.forEach((p, i) => {
        const n = i + 1, L = layers.byNum(n), removed = reqFull.levels[reqFull.levels.length - 1 - i];
        push({ id: 'decap-' + n, phase: 'decap', node: 'server', layer: n, from: n === 1 ? 'server-1' : 'server-' + (n - 1), to: 'server-' + n,
          duration: d.decap, pdu: p, label: 'Decapsulate · L' + n + ' ' + L.name,
          console: { pdu: layers.consoleId(n), status: c.decapStatus, detail: L.decap, tone: 'success' }, log: unwrapLog(removed, p) });
      });

      push({ id: 'process', phase: 'process', node: 'server', layer: 7, from: 'server-7', to: 'server-7', duration: d.process, pdu: resBare, response: true,
        label: scenario.server.label + ' responds', console: fill(Object.assign({}, c.process, sc.process), vars),
        log: scenario.server.label + ' builds ' + scenario.response.label + ' (' + fmt(resBare.size) + ' B)' });

      push({ id: 'respond', phase: 'respond', node: 'server', from: 'server-7', to: 'server-1', duration: d.respond, pdu: resFull, frames: res, response: true,
        label: 'Encapsulate response · L7 → L1', console: c.response,
        log: 'Response encapsulated: ' + resFull.levels.filter((l) => !l.virtual).map((l) => l.name).join(' · ') + (resFull.segments > 1 ? ' (frame 1 of ' + resFull.segments + ', ' + fmt(resFull.size) + ' B)' : ' (' + fmt(resFull.size) + ' B)') });

      push({ id: 'return', phase: 'return', node: 'link', from: 'server-1', to: 'client-1', duration: d.return, pdu: resFull, response: true,
        label: 'On the wire → ' + scenario.client.ip, console: c.response, log: fmt(resFull.wireBytes) + ' B travel back to ' + scenario.client.ip });

      push({ id: 'deliver', phase: 'deliver', node: 'client', from: 'client-1', to: 'client-7', duration: d.deliver, pdu: resBare, frames: Pdu.decapsulate(resFull), response: true,
        label: 'Decapsulate response · L1 → L7', console: c.deliver, log: 'Client strips every header; ' + scenario.response.label + ' reaches the app' });

      push({ id: 'render', phase: 'render', node: 'client', layer: 7, from: 'client-7', to: 'client-app', duration: d.render, pdu: resBare, response: true,
        label: 'Rendered · ' + (scenario.response.tag || 'done'), console: fill(Object.assign({}, c.done, sc.done), vars),
        log: scenario.response.tag + ' · ' + scenario.response.text.split('\r\n')[0] });

      return steps;
    }

    const totalDuration = (steps) => steps.reduce((n, s) => n + s.duration, 0);

    /* ---------- what is on screen at time t within a step (pure; views just render it) ---------- */

    /** Multi-layer steps (respond / deliver) walk through `frames`; index of the frame shown at t. */
    function frameIndex(step, t) {
      if (!step || !step.frames) return -1;
      return Math.max(0, Math.min(step.frames.length - 1, Math.floor((t || 0) * step.frames.length)));
    }

    /** The PDU visible at time t (null before the application has produced data). */
    function pduAt(step, t) {
      if (!step) return null;
      return step.frames ? step.frames[frameIndex(step, t)] : step.pdu;
    }

    /** The layer being processed at time t (null while on the wire / before data exists). */
    function layerAt(step, t) {
      if (!step) return null;
      if (!step.frames) return step.layer;
      const k = frameIndex(step, t);
      return step.phase === 'respond' ? 7 - k : k + 1;
    }

    /** Direction the data moves through the stack: 'down' (encapsulating), 'up' (decapsulating) or null. */
    function directionOf(step) {
      if (!step) return null;
      return { encap: 'down', respond: 'down', decap: 'up', deliver: 'up', process: 'up', render: 'up' }[step.phase] || null;
    }

    const range = (a, b) => { const out = []; for (let i = a; i <= b; i++) out.push(i); return out; };

    /**
     * Highlight state for the two protocol stacks drawn on the stage.
     * mode: 'encap' (headers being added) or 'decap' (headers being removed).
     */
    function rungState(step, t) {
      const blank = () => ({ active: null, done: [], mode: null });
      const S = { client: blank(), server: blank() };
      if (!step) return S;
      const L = layerAt(step, t);
      const all = range(1, 7);
      switch (step.phase) {
        case 'encap': S.client = { active: L, done: range(L + 1, 7), mode: 'encap' }; break;
        case 'transit': S.client = { active: null, done: all, mode: 'encap' }; break;
        case 'decap': S.client = { active: null, done: all, mode: 'encap' }; S.server = { active: L, done: range(1, L - 1), mode: 'decap' }; break;
        case 'process': S.server = { active: 7, done: range(1, 6), mode: 'decap' }; break;
        case 'respond': S.server = { active: L, done: range(L + 1, 7), mode: 'encap' }; break;
        case 'return': S.server = { active: null, done: all, mode: 'encap' }; break;
        case 'deliver': S.client = { active: L, done: range(1, L - 1), mode: 'decap' }; break;
        case 'render': S.client = { active: 7, done: range(1, 6), mode: 'decap' }; break;
        default: break;
      }
      return S;
    }

    return { build, totalDuration, wrapLog, unwrapLog, frameIndex, pduAt, layerAt, directionOf, rungState };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
