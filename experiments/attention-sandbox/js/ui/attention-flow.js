/**
 * AttentionFlow (L3): bipartite SVG. Queries on top, keys below, one curve per
 * (query, key) pair whose width and opacity follow the attention weight.
 * Geometry is rebuilt only when tokens or size change; value changes only
 * restyle paths, so CSS transitions ease the arcs between states.
 * Colours come from CSS tokens (classes), so theme switches need no repaint.
 * Emits 'hover' (index | -1) and 'pick' (index).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.AttentionFlow', function (JB) {
    const Component = JB.require('core.Component');
    const ui = JB.require('pg.attentionSandbox.ui');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = (tag, attrs) => { const el = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k])); return el; };

    class AttentionFlow extends Component {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
