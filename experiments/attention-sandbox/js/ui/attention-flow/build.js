/** Laying out and drawing the arcs. */
JB.module('pg.attentionSandbox.parts.AttentionFlowBuild', (JB) => {
  const Component = JB.require('core.Component');
  const ui = JB.require('pg.attentionSandbox.ui');
  const { svg } = JB.require('pg.attentionSandbox.parts.AttentionFlowKit');

  class AttentionFlowBuild extends Component {
    layout(force) {
      const r = this.result;
      const w = Math.round(this.el.clientWidth), h = Math.round(this.el.clientHeight);
      const sig = r.tokens.map((t) => t.text).join('\u0001') + '|' + w + 'x' + h;
      if (force || sig !== this.sig) { this.sig = sig; this.build(w, h); }
      this.update();
    }

    build(w, h) {
      const { tokens } = this.result;
      const n = tokens.length;
      const o = this.opts;
      this.svg.replaceChildren();
      this.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      this.paths = [];
      this.nodes = [];
      if (!n || w < 10 || h < 60) return;
      const mx = Math.min(64, Math.max(26, w * 0.06));
      const step = n > 1 ? (w - mx * 2) / (n - 1) : 0;
      const xs = tokens.map((_, i) => (n > 1 ? mx + i * step : w / 2));
      const y0 = o.top + 8, y1 = h - o.bottom, mid = (y0 + y1) / 2;
      const maxChars = Math.max(2, Math.floor((n > 1 ? step : w) / 7.4));

      const arcs = svg('g', { class: 'as-arcs' });
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const p = svg('path', { d: 'M' + xs[i] + ' ' + y0 + ' C' + xs[i] + ' ' + mid + ' ' + xs[j] + ' ' + mid + ' ' + xs[j] + ' ' + y1, 'data-i': i, 'data-j': j });
          arcs.appendChild(p);
          this.paths.push(p);
        }
      }
      const nodes = svg('g', { class: 'as-nodes' });
      tokens.forEach((t, i) => {
        const g = svg('g', { class: 'as-node', 'data-i': i, tabindex: '-1' });
        g.appendChild(svg('rect', { class: 'as-hit', x: xs[i] - Math.max(14, step / 2), y: 0, width: Math.max(28, step), height: h }));
        g.appendChild(svg('circle', { class: 'q', cx: xs[i], cy: y0, r: 5 }));
        g.appendChild(svg('circle', { class: 'k', cx: xs[i], cy: y1, r: 5 }));
        const label = ui.clip(t.text, maxChars);
        const tq = svg('text', { class: 'lbl', x: xs[i], y: y0 - 12, 'text-anchor': 'middle' }); tq.textContent = label;
        const tk = svg('text', { class: 'lbl', x: xs[i], y: y1 + 20, 'text-anchor': 'middle' }); tk.textContent = label;
        const pc = svg('text', { class: 'pct', x: xs[i], y: y1 + 34, 'text-anchor': 'middle' });
        g.append(tq, tk, pc);
        nodes.appendChild(g);
        this.nodes.push({ g, pc });
      });
      const cap = (txt, y, cls) => { const el = svg('text', { class: 'as-cap ' + cls, x: 8, y, 'text-anchor': 'start' }); el.textContent = txt; return el; };
      this.svg.append(arcs, nodes, cap('Q', y0 + 4, 'q'), cap('K', y1 + 4, 'k'));
    }
  }

  return AttentionFlowBuild;
});
