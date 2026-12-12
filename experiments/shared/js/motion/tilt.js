/**
 * Tilt: subtle 3D perspective tilt with a moving glare highlight.
 *   <article data-tilt="6">   (value = max degrees, default 5)
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Tilt', function (JB) {
    const Behavior = JB.require('motion.Behavior');
    const { clamp } = JB.require('math');

    class Tilt extends Behavior {
      static attr = 'tilt';
      static hoverOnly = true;

      init() {
        const max = this.num(5);
        if (!this.el.querySelector(':scope > .jb-glare')) {
          const g = document.createElement('span'); g.className = 'jb-glare'; g.setAttribute('aria-hidden', 'true');
          this.el.appendChild(g);
        }
        this.listen(this.el, 'pointermove', (e) => {
          const r = this.el.getBoundingClientRect();
          const px = clamp((e.clientX - r.left) / r.width, 0, 1), py = clamp((e.clientY - r.top) / r.height, 0, 1);
          this.el.classList.add('tilting');
          this.el.style.setProperty('--rx', ((0.5 - py) * max * 2).toFixed(2) + 'deg');
          this.el.style.setProperty('--ry', ((px - 0.5) * max * 2).toFixed(2) + 'deg');
          this.el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
          this.el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
          this.el.style.setProperty('--lift', '-4px');
        }, { passive: true });
        this.listen(this.el, 'pointerleave', () => {
          this.el.classList.remove('tilting');
          ['--rx', '--ry', '--lift'].forEach((p) => this.el.style.removeProperty(p));
        });
      }
    }
    return Tilt;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
