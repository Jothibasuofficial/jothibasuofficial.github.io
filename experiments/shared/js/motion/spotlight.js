/**
 * Spotlight: a soft radial light that follows the cursor across a surface.
 * Pair with the .jb-spot class (components.css) which renders the gradient.
 *   <article class="jb-card jb-spot" data-spotlight>
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Spotlight', function (JB) {
    const Behavior = JB.require('motion.Behavior');

    class Spotlight extends Behavior {
      static attr = 'spotlight';
      static hoverOnly = true;

      init() {
        this.el.classList.add('jb-spot');
        this.listen(this.el, 'pointermove', (e) => {
          const r = this.el.getBoundingClientRect();
          this.el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          this.el.style.setProperty('--my', (e.clientY - r.top) + 'px');
        }, { passive: true });
      }
    }
    return Spotlight;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
