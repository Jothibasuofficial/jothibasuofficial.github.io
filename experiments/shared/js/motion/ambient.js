/**
 * Ambient: the page background shared with the main portfolio: blurred brand
 * orbs that parallax against the cursor.
 *   <div class="jb-ambient" data-ambient>…</div>   (JB.chrome injects one automatically)
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Ambient', function (JB) {
    const Behavior = JB.require('motion.Behavior');
    const { lerp } = JB.require('math');

    class Ambient extends Behavior {
      static attr = 'ambient';
      static hoverOnly = true;

      static markup() {
        return '<i class="jb-orb a"></i><i class="jb-orb b"></i>';
      }

      init() {
        if (!this.el.children.length) this.el.innerHTML = Ambient.markup();
        const orbs = this.el.querySelectorAll('.jb-orb');
        const p = Behavior.pointer;
        let ox = 0, oy = 0;
        this.every(() => {
          if (!p.inside) return;
          const tx = (p.x / innerWidth - 0.5) * 30, ty = (p.y / innerHeight - 0.5) * 30;
          ox = lerp(ox, tx, 0.05); oy = lerp(oy, ty, 0.05);
          orbs.forEach((o, i) => { const k = i ? -1 : 1; o.style.transform = 'translate(' + (ox * k).toFixed(1) + 'px,' + (oy * k).toFixed(1) + 'px)'; });
        });
      }
    }
    return Ambient;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
