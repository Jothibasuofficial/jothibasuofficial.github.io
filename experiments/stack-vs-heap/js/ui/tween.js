/**
 * NumberTween: smoothly counts a readout from its current value to a new one
 * on the shared ticker (instant under prefers-reduced-motion).
 *   const t = new NumberTween(el, { format: (v) => v + ' B' }).mount(); t.set(128);
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.NumberTween', function (JB) {
    const Component = JB.require('core.Component');
    const { ease } = JB.require('math');

    class NumberTween extends Component {
      static defaults = { duration: 480, format: (v) => String(Math.round(v)) };

      init() { this.value = 0; this.stop = null; this.render(0); this.addCleanup(() => this.stop && this.stop()); }

      render(v) { this.el.textContent = this.opts.format(v); }

      set(target) {
        if (this.stop) { this.stop(); this.stop = null; }
        const from = this.value;
        this.value = target;
        if (from === target || JB.dom.prefersReducedMotion()) { this.render(target); return; }
        JB.dom.replay(this.el, 'svh-tick');
        const t0 = performance.now();
        this.stop = JB.core.ticker.add(() => {
          const t = Math.min(1, (performance.now() - t0) / this.opts.duration);
          this.render(from + (target - from) * ease.outCubic(t));
          if (t >= 1 && this.stop) { this.stop(); this.stop = null; }
        });
      }
    }
    return NumberTween;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
