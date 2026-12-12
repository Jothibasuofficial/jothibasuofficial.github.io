/**
 * Number tween for readouts (virtual clock, counters, step index). Runs on the
 * shared ticker, cancels a previous tween on the same element and jumps
 * straight to the value when the user prefers reduced motion.
 *
 *   JB.pg.jsVisualize.tween(el, 120, { format: (v) => v + ' ms' });
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.tween', function (JB) {
    const { ease } = JB.require('math');
    const running = new WeakMap();

    function tween(el, to, opts) {
      if (!el) return;
      const o = Object.assign({ duration: 450, format: (v) => String(Math.round(v)) }, opts);
      const stop = running.get(el);
      if (stop) stop();
      const from = parseFloat(el.dataset.value || '0') || 0;
      el.dataset.value = String(to);
      if (from === to || JB.dom.prefersReducedMotion()) { el.textContent = o.format(to); running.delete(el); return; }
      const t0 = performance.now();
      const off = JB.core.ticker.add(() => {
        const t = Math.min(1, (performance.now() - t0) / o.duration);
        el.textContent = o.format(from + (to - from) * ease.outCubic(t));
        if (t >= 1) { off(); running.delete(el); el.textContent = o.format(to); }
      });
      running.set(el, off);
    }
    return tween;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
