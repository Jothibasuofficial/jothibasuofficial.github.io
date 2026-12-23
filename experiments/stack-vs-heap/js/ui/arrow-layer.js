/**
 * ArrowLayer: draws reference pointers as SVG curves over the arena.
 * Geometry is read from the DOM (port dot -> target card), so it works for any
 * layout (side by side on desktop, stacked on mobile) and while cards move.
 * New pointers draw themselves in; follow(ms) re-routes every frame while CSS
 * transitions run or a card is dragged. Colours come from CSS tokens
 * (var(--jb-accent) ...), and draw() is re-run on theme change.
 *
 *   arrows.set(links, (link) => ({ from: portEl, to: cardEl }));  arrows.follow(700);
 */
JB.module('pg.stackVsHeap.ArrowLayer', (JB) => {
  const { route } = JB.require('pg.stackVsHeap.parts.ArrowLayerRoute');
  const ArrowLayerDraw = JB.require('pg.stackVsHeap.parts.ArrowLayerDraw');

  class ArrowLayer extends ArrowLayerDraw {
    static defaults = { content: null };

    init() {
      this.content = this.opts.content || this.el.parentElement;
      this.links = [];
      this.resolve = () => null;
      this.items = new Map();
      this.hl = null;
      this.stopFollow = null;
      this.addCleanup(() => this.stopFollow && this.stopFollow());
    }

    set(links, resolve) { this.links = links; this.resolve = resolve; this.draw(); }

    /** Re-route every frame for `ms` (while cards / frames animate). */
    follow(ms) {
      const until = performance.now() + (JB.dom.prefersReducedMotion() ? 0 : ms || 700);
      if (this.stopFollow) { this.until = Math.max(this.until, until); return; }
      this.until = until;
      this.stopFollow = JB.core.ticker.add(() => {
        this.draw();
        if (performance.now() > this.until) { this.stopFollow(); this.stopFollow = null; }
      });
      this.draw();
    }

    /** Emphasise a set of link keys (others dim); null clears. */
    highlight(keys) { this.hl = keys && keys.size ? keys : null; this.draw(); }

    count() { return this.items.size; }
  }
  ArrowLayer.route = route;
  return ArrowLayer;
});
