/**
 * EmbeddingMap (L2): canvas scatter of the 2-D PCA projection of each token's
 * toy embedding. Lines join pairs whose cosine similarity clears a threshold.
 * Nodes ease toward new positions when the sentence changes, pop in when new,
 * and drift gently (paused under prefers-reduced-motion).
 * Emits 'hover' (index | -1) and 'pick' (index | -1).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.EmbeddingMap', function (JB) {
    const Component = JB.require('core.Component');
    const config = JB.require('pg.attentionSandbox.config');
    const ui = JB.require('pg.attentionSandbox.ui');
    const { damp } = JB.math;

    class EmbeddingMap extends Component {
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

      refreshColors() { this.colors = ui.palette(); this.dirty = true; }

      resize() {
        const r = this.el.getBoundingClientRect();
        this.dpr = Math.min(2, globalThis.devicePixelRatio || 1);
        this.w = Math.max(1, r.width);
        this.h = Math.max(1, r.height);
        this.canvas.width = Math.round(this.w * this.dpr);
        this.canvas.height = Math.round(this.h * this.dpr);
        this.canvas.style.width = this.w + 'px';
        this.canvas.style.height = this.h + 'px';
        this.dirty = true;
      }

      setData(result) {
        const prev = this.nodes;
        this.nodes = result.tokens.map((t, i) => {
          const [tx, ty] = result.map[i];
          const old = prev[i];
          const node = old && old.text === t.text ? old : { x: old ? old.x : tx * 0.3, y: old ? old.y : ty * 0.3, s: 0 };
          return Object.assign(node, { text: t.text, piece: t.piece, tx, ty });
        });
        // Identical tokens ("The" / "the") share one vector: label the first copy "×k", hide the rest.
        const seen = new Map();
        this.nodes.forEach((n) => { const k = n.text.toLowerCase(); seen.set(k, (seen.get(k) || 0) + 1); });
        const first = new Set();
        this.nodes.forEach((n) => {
          const k = n.text.toLowerCase();
          n.dup = first.has(k);
          first.add(k);
          n.label = ui.clip(n.text, 14) + (!n.dup && seen.get(k) > 1 ? ' ×' + seen.get(k) : '');
        });
        this.edges = [];
        const sim = result.similarity;
        for (let i = 0; i < sim.length; i++) for (let j = i + 1; j < sim.length; j++) {
          if (sim[i][j] >= config.SIMILARITY_EDGE && !this.nodes[i].dup && !this.nodes[j].dup) this.edges.push({ i, j, s: sim[i][j] });
        }
        this.dirty = true;
      }

      setFocus(f) { if (f !== this.focus) { this.focus = f; this.dirty = true; } }

      hit(e) {
        const r = this.canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        let best = -1, bestD = 22;
        this.nodes.forEach((n, i) => {
          const d = Math.min(Math.hypot(x - n.px, y - n.py), Math.hypot(x - n.px, y - (n.py - 16)));
          if (d < bestD) { bestD = d; best = i; }
        });
        return best;
      }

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

      draw(time) {
        const { ctx, w, h, dpr, colors: c, opts: o } = this;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const innerW = Math.max(1, w - o.pad * 2);
        const innerH = Math.max(1, h - o.padTop - o.padBottom);
        this.nodes.forEach((n, i) => {
          n.px = o.pad + ((n.x + 1) / 2) * innerW + (time ? Math.sin(time + i * 2) * 5 : 0);
          n.py = o.padTop + (1 - (n.y + 1) / 2) * innerH + (time ? Math.cos(time + i * 3) * 3 : 0);
        });

        ctx.font = '600 10px ' + c.mono;
        ctx.fillStyle = c.subtle;
        ctx.textAlign = 'right';
        ctx.fillText('PC1 →', w - 12, h - 10);
        ctx.textAlign = 'left';
        ctx.fillText('↑ PC2', 12, 16);

        // Map the focus onto the first copy of a duplicated token, which carries the label and edges.
        const fn = this.nodes[this.focus];
        const f = fn ? this.nodes.findIndex((n) => n.text.toLowerCase() === fn.text.toLowerCase()) : -1;
        ctx.lineCap = 'round';
        this.edges.forEach((e) => {
          const a = this.nodes[e.i], b = this.nodes[e.j];
          if (!a || !b) return;
          const strength = (e.s - config.SIMILARITY_EDGE) / (1 - config.SIMILARITY_EDGE);
          const on = f >= 0 && (e.i === f || e.j === f);
          ctx.strokeStyle = on ? c.accent2 : c.accent;
          ctx.globalAlpha = (on ? 0.45 + 0.5 * strength : 0.12 + 0.35 * strength) * (f >= 0 && !on ? 0.35 : 1) * Math.min(a.s, b.s);
          ctx.lineWidth = on ? 2.4 : 1;
          ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
        });
        ctx.globalAlpha = 1;

        this.nodes.forEach((n, i) => {
          const on = i === f;
          const r = 6 * n.s;
          if (on) { ctx.globalAlpha = 0.18; ctx.fillStyle = c.accent2; ctx.beginPath(); ctx.arc(n.px, n.py, 15, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
          ctx.beginPath(); ctx.arc(n.px, n.py, r, 0, Math.PI * 2);
          ctx.fillStyle = on ? c.accent2 : c.accent;
          ctx.globalAlpha = f >= 0 && !on ? 0.55 : 1;
          ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = c.surface; ctx.stroke();
        });

        ctx.font = '700 11px ' + c.mono;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Greedy label placement: above, below, right, left; first spot that does not collide wins.
        const placed = [];
        const hits = (r) => placed.some((q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h);
        const order = this.nodes.map((n, i) => i).sort((a, b) => (a === f ? -1 : b === f ? 1 : a - b));
        order.forEach((i) => {
          const n = this.nodes[i];
          if (n.dup) return;
          const on = i === f;
          const label = n.label;
          const tw = ctx.measureText(label).width + 12;
          const spots = [[0, -17], [0, 19], [tw / 2 + 12, 0], [-tw / 2 - 12, 0]];
          let lx = n.px, ly = n.py - 17;
          for (const [dx, dy] of spots) {
            const r = { x: n.px + dx - tw / 2, y: n.py + dy - 9, w: tw, h: 18 };
            if (!hits(r)) { lx = n.px + dx; ly = n.py + dy; break; }
          }
          placed.push({ x: lx - tw / 2, y: ly - 9, w: tw, h: 18 });
          ctx.globalAlpha = (f >= 0 && !on ? 0.6 : 1) * n.s;
          ctx.fillStyle = c.elevated;
          ctx.strokeStyle = on ? c.accent2 : c.line;
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(lx - tw / 2, ly - 9, tw, 18, 6); else ctx.rect(lx - tw / 2, ly - 9, tw, 18);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = on ? c.accent2 : n.piece ? c.muted : c.text;
          ctx.fillText(label, lx, ly + 0.5);
        });
        ctx.globalAlpha = 1;
        ctx.textBaseline = 'alphabetic';
      }
    }
    return EmbeddingMap;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
