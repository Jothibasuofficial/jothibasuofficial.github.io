/**
 * EmbeddingMap (L2): canvas scatter of the 2-D PCA projection of each token's
 * toy embedding. Lines join pairs whose cosine similarity clears a threshold.
 * Nodes ease toward new positions when the sentence changes, pop in when new,
 * and drift gently (paused under prefers-reduced-motion).
 * Emits 'hover' (index | -1) and 'pick' (index | -1).
 */
JB.module('pg.attentionSandbox.EmbeddingMap', (JB) => {
  const ui = JB.require('pg.attentionSandbox.ui');
  const { damp } = JB.math;
  const EmbeddingMapData = JB.require('pg.attentionSandbox.parts.EmbeddingMapData');

  class EmbeddingMap extends EmbeddingMapData {
    static defaults = { pad: 48, padTop: 34, padBottom: 26, drift: true };

    init() {
      this.canvas = this.el.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.nodes = [];
      this.edges = [];
      this.focus = -1;
      this.hoverIdx = -1;
      this.dirty = true;
      this.colors = ui.palette();
      this.observe(new ResizeObserver(() => this.resize())).observe(this.el);
      this.resize();
      this.listen(this.canvas, 'pointermove', (e) => {
        const i = this.hit(e);
        this.canvas.style.cursor = i >= 0 ? 'pointer' : '';
        if (i !== this.hoverIdx) { this.hoverIdx = i; this.emit('hover', i); }
      });
      this.listen(this.canvas, 'pointerleave', () => { if (this.hoverIdx !== -1) { this.hoverIdx = -1; this.emit('hover', -1); } });
      this.listen(this.canvas, 'click', (e) => this.emit('pick', this.hit(e)));
      this.every((dt, now) => this.frame(dt, now));
    }

    setFocus(f) { if (f !== this.focus) { this.focus = f; this.dirty = true; } }

    frame(dt, now) {
      const reduce = JB.dom.prefersReducedMotion();
      let moving = false;
      this.nodes.forEach((n) => {
        if (reduce) { n.x = n.tx; n.y = n.ty; n.s = 1; return; }
        n.x = damp(n.x, n.tx, 7, dt); n.y = damp(n.y, n.ty, 7, dt); n.s = damp(n.s, 1, 9, dt);
        if (Math.abs(n.x - n.tx) + Math.abs(n.y - n.ty) + (1 - n.s) > 0.002) moving = true;
      });
      const drifting = !reduce && this.opts.drift && this.nodes.length > 0;
      if (!drifting && !moving && !this.dirty) return;
      this.dirty = false;
      this.draw(drifting ? now / 1600 : 0);
    }
  }
  return EmbeddingMap;
});
