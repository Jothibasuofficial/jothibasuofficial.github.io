/**
 * Letters: splits a word into characters that lift and colour toward the cursor
 * (the "Engineering Jothibasu" effect from the main portfolio hero).
 *   <span data-letters>poking at it.</span>
 * Screen readers still get the whole word via aria-label.
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Letters', function (JB) {
    const Behavior = JB.require('motion.Behavior');

    class Letters extends Behavior {
      static attr = 'letters';
      static hoverOnly = true;
      static defaults = { radius: 180, lift: 10, scale: 0.15 };

      init() {
        const text = this.el.textContent;
        this.el.setAttribute('aria-label', text);
        this.el.classList.add('jb-letters');
        this.el.innerHTML = '';
        this.chars = Array.from(text).map((c) => {
          const s = document.createElement('span');
          s.className = 'ch'; s.setAttribute('aria-hidden', 'true');
          s.textContent = c === ' ' ? ' ' : c;
          this.el.appendChild(s);
          return s;
        });
        const { radius, lift, scale } = this.opts;
        this.listen(window, 'pointermove', (e) => {
          this.chars.forEach((ch) => {
            const r = ch.getBoundingClientRect();
            const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
            if (d < radius) {
              const p = (radius - d) / radius;
              ch.style.color = 'var(--jb-pink)';
              ch.style.transform = 'translateY(' + (-lift * p).toFixed(2) + 'px) scale(' + (1 + scale * p).toFixed(3) + ')';
            } else if (ch.style.transform) { ch.style.color = ''; ch.style.transform = ''; }
          });
        }, { passive: true });
        this.addCleanup(() => { this.el.textContent = text; });
      }
    }
    return Letters;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
