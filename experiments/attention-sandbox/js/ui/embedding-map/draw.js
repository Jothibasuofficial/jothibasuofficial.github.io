/** Painting the map. */
JB.module('pg.attentionSandbox.parts.EmbeddingMapDraw', (JB) => {
  const Component = JB.require('core.Component');
  const config = JB.require('pg.attentionSandbox.config');
  const ui = JB.require('pg.attentionSandbox.ui');

  class EmbeddingMapDraw extends Component {
    refreshColors() { this.colors = ui.palette(); this.dirty = true; }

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

  return EmbeddingMapDraw;
});
