/**
 * Ticker: one shared requestAnimationFrame loop for the whole page.
 * Pauses while the tab is hidden, clamps huge deltas (after sleep / tab switch),
 * and lets any number of systems subscribe without each running its own rAF.
 *
 *   const stop = JB.core.ticker.add((dt, now) => { ... });   // dt in seconds
 */
(function (JB) {
  'use strict';
  var api = JB.module('core.ticker', function () {
    const subs = new Set();
    const raf = globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame.bind(globalThis) : (cb) => setTimeout(() => cb(Date.now()), 16);
    let running = false, last = 0, paused = false;
    const MAX_DT = 1 / 20;

    function frame(now) {
      if (!running) return;
      const dt = last ? Math.min((now - last) / 1000, MAX_DT) : 0;
      last = now;
      if (!paused) subs.forEach((fn) => { try { fn(dt, now); } catch (e) { console.error('[JB] ticker subscriber failed', e); subs.delete(fn); } });
      if (subs.size) raf(frame); else { running = false; last = 0; }
    }

    function add(fn) {
      subs.add(fn);
      if (!running) { running = true; last = 0; raf(frame); }
      return () => subs.delete(fn);
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; });
    }

    return { add, get size() { return subs.size; } };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
