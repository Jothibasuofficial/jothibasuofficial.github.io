/**
 * Heap layout: deterministic positions for heap cards. Pure (numbers in, numbers out).
 *   - wide enough: one column per reference depth (stack -> depth 1 -> depth 2 ...),
 *     so arrows read left to right like the object graph;
 *   - too narrow (or opts.mode === 'masonry'): masonry in (depth, id) order into as many columns as fit.
 * Within a column, cards keep allocation order, so layouts are stable step to step.
 *
 *   layout(nodes, { width: 600, heights: { 1: 90 } }) -> { pos: { 1: { x, y } }, width, height, columns, mode }
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.layout', function (JB) {
    const config = JB.require('pg.stackVsHeap.config');

    function columnsFor(width, cardWidth, gapX, pad) {
      return Math.max(1, Math.floor((width - 2 * pad + gapX) / (cardWidth + gapX)));
    }

    function layout(nodes, opts) {
      const o = Object.assign({ width: 600, heights: {}, defaultHeight: 96 }, config.layout, opts);
      const cw = o.cardWidth, pad = o.pad;
      const cols = columnsFor(o.width, cw, o.gapX, pad);
      const sorted = nodes.slice().sort((a, b) => (a.depth || 1) - (b.depth || 1) || a.id - b.id);
      const maxDepth = sorted.reduce((m, n) => Math.max(m, n.depth || 1), 1);
      const colY = new Array(cols).fill(pad);
      const pos = {};
      const h = (n) => o.heights[n.id] || o.defaultHeight;
      const mode = o.mode === 'masonry' || maxDepth > cols ? 'masonry' : 'depth';
      sorted.forEach((n) => {
        let c;
        if (mode === 'depth') c = (n.depth || 1) - 1;
        else { c = 0; for (let k = 1; k < cols; k++) if (colY[k] < colY[c] - 0.5) c = k; }
        pos[n.id] = { x: pad + c * (cw + o.gapX), y: colY[c] };
        colY[c] += h(n) + o.gapY;
      });
      const used = mode === 'depth' ? maxDepth : Math.min(cols, sorted.length);
      return { pos, width: pad * 2 + used * cw + Math.max(0, used - 1) * o.gapX, height: Math.max(...colY) - o.gapY + pad, columns: cols, mode };
    }

    /** Keep a dragged card inside the canvas. */
    function clampPos(p, size, bounds) {
      return { x: Math.max(0, Math.min(bounds.width - size.width, p.x)), y: Math.max(0, Math.min(Math.max(bounds.height, p.y + size.height) - size.height, p.y)) };
    }

    return { layout, columnsFor, clampPos };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
