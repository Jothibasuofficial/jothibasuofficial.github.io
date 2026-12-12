/**
 * Ripple: material-style press feedback from the exact pointer position.
 * Auto-applies to .jb-btn and any [data-ripple].
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Ripple', function (JB) {
    const Behavior = JB.require('motion.Behavior');

    class Ripple extends Behavior {
      static attr = 'ripple';
      static get selector() { return '[data-ripple], .jb-btn'; }

      init() {
        this.listen(this.el, 'pointerdown', (e) => {
          if (e.button !== 0) return;
          const r = this.el.getBoundingClientRect();
          const size = Math.max(r.width, r.height) * 2;
          const s = document.createElement('span');
          s.className = 'jb-ripple';
          s.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px';
          this.el.appendChild(s);
          setTimeout(() => s.remove(), 650);
        });
      }
    }
    return Ripple;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
