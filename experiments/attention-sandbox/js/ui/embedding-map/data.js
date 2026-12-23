/** Points and hit testing. */
JB.module('pg.attentionSandbox.parts.EmbeddingMapData', (JB) => {
  const config = JB.require('pg.attentionSandbox.config');
  const ui = JB.require('pg.attentionSandbox.ui');
  const EmbeddingMapDraw = JB.require('pg.attentionSandbox.parts.EmbeddingMapDraw');

  class EmbeddingMapData extends EmbeddingMapDraw {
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
  }

  return EmbeddingMapData;
});
