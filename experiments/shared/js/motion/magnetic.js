/**
 * Magnetic: element drifts toward a nearby cursor with a spring-like lerp.
 * Writes the independent `translate` property so it composes with any CSS
 * `transform` the element already animates (hover lifts, tilt, etc).
 *   <a class="jb-btn" data-magnetic="0.25">   (value = pull strength, default 0.2)
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Magnetic', function (JB) {
    const Behavior = JB.require('motion.Behavior');
    const { lerp } = JB.require('math');

    class Magnetic extends Behavior {
      static attr = 'magnetic';
      static hoverOnly = true;
      static defaults = { radius: 24, ease: 0.16 };

      init() {
        this.x = 0; this.y = 0;
        const strength = this.num(0.2);
        const p = Behavior.pointer;
        this.every(() => {
          const r = this.el.getBoundingClientRect();
          let tx = 0, ty = 0;
          if (p.inside && r.width) {
            const dx = p.x - (r.left + r.width / 2), dy = p.y - (r.top + r.height / 2);
            const reach = Math.max(r.width, r.height) * 0.75 + this.opts.radius;
            if (Math.hypot(dx, dy) < reach) { tx = dx * strength; ty = dy * strength * 1.3; }
          }
          this.x = lerp(this.x, tx, this.opts.ease); this.y = lerp(this.y, ty, this.opts.ease);
          if (Math.abs(this.x) < 0.02 && Math.abs(this.y) < 0.02 && !tx && !ty) { if (this.el.style.translate) this.el.style.translate = ''; return; }
          this.el.style.translate = this.x.toFixed(2) + 'px ' + this.y.toFixed(2) + 'px';
        });
        this.addCleanup(() => { this.el.style.translate = ''; });
      }
    }
    return Magnetic;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
