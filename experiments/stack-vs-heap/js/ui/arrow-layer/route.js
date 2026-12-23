/** The curve of one pointer. */
JB.module('pg.stackVsHeap.parts.ArrowLayerRoute', () => {
  /** Pure: cubic path + arrowhead for a pointer from point `a` to box `b` (exported for tests). */
  function route(a, b, srcBox) {
    const headY = b.top + Math.min(17, b.height / 2);
    let x2, y2, c1, c2;
    if (srcBox && srcBox.left === b.left && srcBox.top === b.top) {           // self reference
      x2 = b.right; y2 = b.top + 12;
      c1 = [a.x + 46, a.y]; c2 = [x2 + 46, y2];
    } else if (b.left >= a.x + 12) {                                          // target to the right
      x2 = b.left; y2 = headY;
      const dx = Math.max(28, (x2 - a.x) / 2);
      c1 = [a.x + dx, a.y]; c2 = [x2 - dx, y2];
    } else if (srcBox && b.right <= srcBox.left + 4) {                        // target to the left: leave from the left edge
      const sx = srcBox.left;
      x2 = b.right; y2 = headY;
      const dx = Math.max(28, (sx - x2) / 2);
      return finish([sx, a.y], [sx - dx, a.y], [x2 + dx, y2], [x2, y2]);
    } else if (!srcBox && b.top > a.y + 8) {                                  // stack slot above the heap (stacked mobile layout)
      x2 = Math.min(Math.max(a.x - 10, b.left + 18), b.right - 18); y2 = b.top;
      const dy = Math.max(30, (y2 - a.y) / 2);
      c1 = [a.x + 36, a.y + 4]; c2 = [x2, y2 - dy];
    } else {                                                                  // above / overlapping: loop round the right
      x2 = b.right; y2 = headY;
      const out = Math.max(a.x, b.right) + 52;
      c1 = [out, a.y]; c2 = [out, y2];
    }
    return finish([a.x, a.y], c1, c2, [x2, y2]);
  }

  function finish(p0, c1, c2, p3) {
    const r = (n) => Math.round(n * 10) / 10;
    const d = 'M' + r(p0[0]) + ' ' + r(p0[1]) + ' C' + r(c1[0]) + ' ' + r(c1[1]) + ' ' + r(c2[0]) + ' ' + r(c2[1]) + ' ' + r(p3[0]) + ' ' + r(p3[1]);
    let ux = p3[0] - c2[0], uy = p3[1] - c2[1];
    const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
    const s = 7, w = 4.2;
    const bx = p3[0] - ux * s, by = p3[1] - uy * s;
    const head = 'M' + r(p3[0]) + ' ' + r(p3[1]) + ' L' + r(bx - uy * w) + ' ' + r(by + ux * w) + ' L' + r(bx + uy * w) + ' ' + r(by - ux * w) + ' Z';
    return { d, head, end: p3 };
  }

  return { route };
});
