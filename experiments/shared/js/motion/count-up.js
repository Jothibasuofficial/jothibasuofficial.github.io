/**
 * CountUp: animates a number from 0 to its target when first visible.
 *   <b data-count-up="14">14</b>   <b data-count-up="99.9" data-decimals="1" data-suffix="%">
 * The final value is already in the markup, so no-JS and reduced motion read correctly.
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.CountUp', function (JB) {
    const Behavior = JB.require('motion.Behavior');
    const { ease, formatNumber } = JB.require('math');

    class CountUp extends Behavior {
      static attr = 'count-up';
      static defaults = { duration: 1400 };

      /** Pure frame function (exported for tests): value at progress t in [0,1]. */
      static valueAt(target, t) { return target * ease.outExpo(Math.min(1, Math.max(0, t))); }

      init() {
        const target = this.num(0);
        const dp = parseInt(this.el.dataset.decimals || '0', 10);
        const suffix = this.el.dataset.suffix || '';
        const render = (v) => { this.el.textContent = formatNumber(v, dp) + suffix; };
        const run = () => {
          const t0 = performance.now();
          const stop = JB.require('core.ticker').add(() => {
            const t = (performance.now() - t0) / this.opts.duration;
            render(CountUp.valueAt(target, t));
            if (t >= 1) { stop(); render(target); }
          });
          this.addCleanup(stop);
        };
        render(0);
        if (typeof IntersectionObserver === 'undefined') { render(target); return; }
        const io = this.observe(new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.4 }));
        io.observe(this.el);
      }

      /** Re-run toward a new value (e.g. live counters). */
      static set(el, value) { el.setAttribute('data-count-up', value); el.textContent = formatNumber(value, parseInt(el.dataset.decimals || '0', 10)) + (el.dataset.suffix || ''); }
    }
    return CountUp;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
