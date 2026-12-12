/**
 * Map geometry: where links run between node boxes, and where a packet sits
 * along one. Pure functions over plain { x, y, w, h } boxes (SVG user units).
 *
 * Each link has two lanes: requests travel on the "-" lane, responses and errors
 * on the "+" lane, whichever direction they flow, so the two never overlap.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.geometry', function () {
    const LANE = 10;

    const center = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

    /** Lane offset for a direction: request = -1, response/error = +1, none = 0. */
    const laneOf = (dir) => (dir === 'request' ? -1 : dir ? 1 : 0);

    /**
     * Straight segment from box a's edge to box b's edge.
     * Horizontal when the boxes are further apart in x than in y, otherwise vertical.
     */
    function route(a, b, lane, gap) {
      const g = gap == null ? 6 : gap;
      const ca = center(a), cb = center(b);
      const dx = cb.x - ca.x, dy = cb.y - ca.y;
      const off = (lane || 0) * LANE;
      if (Math.abs(dx) >= Math.abs(dy)) {
        const s = Math.sign(dx) || 1;
        const y = (ca.y + cb.y) / 2 + off;
        return { x1: ca.x + s * (a.w / 2 + g), y1: y, x2: cb.x - s * (b.w / 2 + g), y2: y, axis: 'x' };
      }
      const s = Math.sign(dy) || 1;
      const x = (ca.x + cb.x) / 2 + off;
      return { x1: x, y1: ca.y + s * (a.h / 2 + g), x2: x, y2: cb.y - s * (b.h / 2 + g), axis: 'y' };
    }

    const length = (seg) => Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);

    /** Point and heading (degrees) at fraction t (0..1) along a segment. */
    function pointAt(seg, t) {
      const k = Math.min(1, Math.max(0, t));
      return { x: seg.x1 + (seg.x2 - seg.x1) * k, y: seg.y1 + (seg.y2 - seg.y1) * k, angle: Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1) * 180 / Math.PI };
    }

    /** Packet pill width for a label (monospace ~6.6 units per char at the map's font size). */
    const pillWidth = (label) => Math.round(22 + String(label || '').length * 6.6);

    return { LANE, center, laneOf, route, length, pointAt, pillWidth };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
