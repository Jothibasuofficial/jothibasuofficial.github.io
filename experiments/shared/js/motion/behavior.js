/**
 * Behavior: a Component that attaches itself declaratively from a data attribute.
 *
 *   class Magnetic extends Behavior { static attr = 'magnetic'; static hoverOnly = true; init() { ... } }
 *   Magnetic.auto();      // mounts on every [data-magnetic] that is not mounted yet
 *
 * Subclasses declare their capability needs (`motionSafe`, `hoverOnly`) and the
 * base class decides whether to run, so accessibility rules live in one place.
 * Also hosts the shared pointer tracker so N behaviours cost one listener.
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.Behavior', function (JB) {
    const Component = JB.require('core.Component');

    /** One passive pointer listener for the whole page. */
    const pointer = { x: -9999, y: -9999, pageX: -9999, pageY: -9999, inside: false, _bound: false };
    function bindPointer() {
      if (pointer._bound || typeof window === 'undefined') return;
      pointer._bound = true;
      window.addEventListener('pointermove', (e) => {
        pointer.x = e.clientX; pointer.y = e.clientY; pointer.pageX = e.pageX; pointer.pageY = e.pageY; pointer.inside = true;
      }, { passive: true });
      document.addEventListener('pointerleave', () => { pointer.inside = false; });
      document.documentElement.addEventListener('mouseleave', () => { pointer.inside = false; });
    }

    class Behavior extends Component {
      /** data-<attr> that activates this behaviour. */
      static attr = '';
      /** Skip entirely when the user prefers reduced motion. */
      static motionSafe = true;
      /** Skip on touch-only devices. */
      static hoverOnly = false;

      static get selector() { return '[data-' + this.attr + ']'; }

      static enabled() {
        const dom = JB.require('dom');
        if (this.motionSafe && dom.prefersReducedMotion()) return false;
        if (this.hoverOnly && !dom.canHover()) return false;
        return true;
      }

      static auto(root) {
        if (!this.attr || !this.enabled()) return [];
        bindPointer();
        return this.attachAll(this.selector, root);
      }

      /** Raw attribute value, e.g. data-magnetic="0.3" -> "0.3". */
      get value() { return this.el.getAttribute('data-' + this.constructor.attr); }
      num(fallback) { const v = parseFloat(this.value); return Number.isFinite(v) ? v : fallback; }
    }

    Behavior.pointer = pointer;
    Behavior.bindPointer = bindPointer;
    return Behavior;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
