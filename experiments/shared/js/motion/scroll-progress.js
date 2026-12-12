/**
 * ScrollProgress: scales an element on X with page (or container) scroll.
 *   <div class="jb-top-progress" data-scroll-progress></div>
 *   <div data-scroll-progress="#modal-body">   (track a specific scroller)
 */
(function (JB) {
  'use strict';
  var api = JB.module('motion.ScrollProgress', function (JB) {
    const Behavior = JB.require('motion.Behavior');

    class ScrollProgress extends Behavior {
      static attr = 'scroll-progress';
      static motionSafe = false;

      static ratio(scrollTop, scrollHeight, clientHeight) {
        const max = scrollHeight - clientHeight;
        return max > 0 ? Math.min(1, Math.max(0, scrollTop / max)) : 0;
      }

      init() {
        const sel = this.value;
        const scroller = sel ? document.querySelector(sel) : null;
        const src = scroller || document.scrollingElement || document.documentElement;
        const target = scroller || window;
        const update = () => { this.el.style.transform = 'scaleX(' + ScrollProgress.ratio(src.scrollTop, src.scrollHeight, src.clientHeight).toFixed(4) + ')'; };
        this.listen(target, 'scroll', update, { passive: true });
        this.listen(window, 'resize', update, { passive: true });
        update();
      }
    }
    return ScrollProgress;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
