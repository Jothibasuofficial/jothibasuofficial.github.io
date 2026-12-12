/**
 * tween(el, to, format): smoothly counts an element's number from its last
 * value to `to` on the shared ticker, then "pops" it (JB.dom.replay).
 * Instant under prefers-reduced-motion. Log-space interpolation keeps jumps
 * such as 1 -> 1,200,000 readable instead of racing through the big digits.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.tween', function (JB) {
    const { ease } = JB.require('math');
    const KEY = '__maTween';

    function tween(el, to, format, opts) {
      if (!el) return;
      const o = Object.assign({ duration: 700, pop: true }, opts);
      const st = el[KEY] || (el[KEY] = { value: null, stop: null });
      const from = st.value;
      st.value = to;
      if (st.stop) { st.stop(); st.stop = null; }
      const done = () => { el.textContent = format(to); if (o.pop && from !== to && from != null) JB.dom.replay(el, 'ma-pop'); };
      if (from == null || from === to || JB.dom.prefersReducedMotion()) { done(); return; }
      const a = Math.log10(Math.max(0, from) + 1), b = Math.log10(Math.max(0, to) + 1);
      const t0 = performance.now();
      st.stop = JB.core.ticker.add(() => {
        const t = Math.min(1, (performance.now() - t0) / o.duration);
        const v = Math.pow(10, a + (b - a) * ease.outCubic(t)) - 1;
        el.textContent = format(t >= 1 ? to : v);
        if (t >= 1) { st.stop(); st.stop = null; done(); }
      });
    }
    return tween;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
