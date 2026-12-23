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
JB.module('pg.osiModel.timeline', (JB) => {
  const { wrapLog, unwrapLog, build } = JB.require('pg.osiModel.parts.TimelineBuild');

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
