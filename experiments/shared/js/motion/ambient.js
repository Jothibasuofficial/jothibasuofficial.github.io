/**
 * Ambient: the page background shared with the main portfolio: blurred brand
 * orbs that parallax against the cursor and a grid that lights up under it.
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
        return '<i class="jb-orb a"></i><i class="jb-orb b"></i><div class="jb-grid-glow"></div>';
      }

      init() {
        if (!this.el.children.length) this.el.innerHTML = Ambient.markup();
        const glow = this.el.querySelector('.jb-grid-glow');
        const orbs = this.el.querySelectorAll('.jb-orb');
        const p = Behavior.pointer;
        let gx = -999, gy = -999, ox = 0, oy = 0, on = false;
        this.every(() => {
          if (!p.inside) { if (on) { document.body.classList.remove('jb-glow-on'); on = false; } return; }
          if (!on) { document.body.classList.add('jb-glow-on'); on = true; gx = p.x; gy = p.y; }
          gx = lerp(gx, p.x, 0.14); gy = lerp(gy, p.y, 0.14);
          if (glow) { glow.style.setProperty('--gx', gx.toFixed(1) + 'px'); glow.style.setProperty('--gy', gy.toFixed(1) + 'px'); }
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
