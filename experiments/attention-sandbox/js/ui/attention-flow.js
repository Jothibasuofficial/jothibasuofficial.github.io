/**
 * AttentionFlow (L3): bipartite SVG. Queries on top, keys below, one curve per
 * (query, key) pair whose width and opacity follow the attention weight.
 * Geometry is rebuilt only when tokens or size change; value changes only
 * restyle paths, so CSS transitions ease the arcs between states.
 * Colours come from CSS tokens (classes), so theme switches need no repaint.
 * Emits 'hover' (index | -1) and 'pick' (index).
 */
JB.module('pg.attentionSandbox.AttentionFlow', (JB) => {
  const { svg } = JB.require('pg.attentionSandbox.parts.AttentionFlowKit');
  const AttentionFlowBuild = JB.require('pg.attentionSandbox.parts.AttentionFlowBuild');

  class AttentionFlow extends AttentionFlowBuild {
    static defaults = { top: 34, bottom: 44 };

    init() {
      this.svg = svg('svg', { class: 'as-flow-svg', role: 'img', 'aria-label': 'Attention arcs from each query token (top) to each key token (bottom)' });
      this.el.appendChild(this.svg);
      this.result = null;
      this.focus = -1;
      this.sig = '';
      this.observe(new ResizeObserver(() => { if (this.result) this.layout(true); })).observe(this.el);
      this.listen(this.svg, 'pointerover', '.as-node', (e, g) => this.emit('hover', +g.dataset.i));
      this.listen(this.svg, 'pointerleave', () => this.emit('hover', -1));
      this.listen(this.svg, 'click', '.as-node', (e, g) => this.emit('pick', +g.dataset.i));
    }

    setData(result) { this.result = result; this.layout(false); }

    setFocus(f) { this.focus = f; this.update(); }

    update() {
      const r = this.result;
      if (!r || !this.paths) return;
      const W = r.weights, f = this.focus, n = r.tokens.length;
      this.svg.classList.toggle('has-focus', f >= 0);
      this.paths.forEach((p, idx) => {
        const i = (idx / n) | 0, j = idx % n;
        const w = (W[i] && W[i][j]) || 0;
        let alpha = w * 0.85;
        let cls = '';
        if (f >= 0) {
          if (j === f) { alpha = w * 1.6; cls = 'is-in'; }
          if (i === f) { alpha = w * 1.4; cls = 'is-out'; }
          if (i !== f && j !== f) alpha = w * 0.04;
        }
        p.setAttribute('class', cls);
        p.style.opacity = Math.min(1, alpha < 0.005 ? 0 : alpha).toFixed(3);
        p.style.strokeWidth = (1 + w * 11).toFixed(2) + 'px';
      });
      this.nodes.forEach((nd, i) => {
        nd.g.classList.toggle('is-focus', i === f);
        nd.pc.textContent = f >= 0 && W[f] ? Math.round(W[f][i] * 100) + '%' : '';
      });
    }
  }
  return AttentionFlow;
});
