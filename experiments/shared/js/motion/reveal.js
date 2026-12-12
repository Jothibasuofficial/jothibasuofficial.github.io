/**
 * Reveal: fades/slides elements in the first time they scroll into view.
 *   <h2 data-reveal>…</h2>  <div data-reveal="left">  <ul data-stagger> <li data-reveal> … (auto delays)
 * CSS (motion.css) owns the motion; this only flips `.is-in` and sets --d.
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Reveal', function (JB) {
    const Behavior = JB.require('motion.Behavior');

    class Reveal extends Behavior {
      static attr = 'reveal';
      static motionSafe = false; // always runs; reduced-motion CSS makes it instant
      static defaults = { step: 70, maxDelay: 560 };
      static io = null;

      static observer() {
        if (Reveal.io || typeof IntersectionObserver === 'undefined') return Reveal.io;
        Reveal.io = new IntersectionObserver((entries) => entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add('is-in'); Reveal.io.unobserve(en.target); }
        }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        return Reveal.io;
      }

      init() {
        const parent = this.el.parentElement;
        if (parent && parent.hasAttribute('data-stagger') && !this.el.style.getPropertyValue('--d')) {
          const i = Array.prototype.indexOf.call(parent.children, this.el);
          this.el.style.setProperty('--d', Math.min(i * this.opts.step, this.opts.maxDelay) + 'ms');
        }
        const io = Reveal.observer();
        if (!io) { this.el.classList.add('is-in'); return; }
        io.observe(this.el);
        this.addCleanup(() => io.unobserve(this.el));
      }
    }
    return Reveal;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
