/** Lines, curves and cells. */
JB.module('pg.kineticXox.parts.BoardViewShapes', (JB) => {
  const BoardViewSpace = JB.require('pg.kineticXox.parts.BoardViewSpace');

  class BoardViewShapes extends BoardViewSpace {
    /** Stroke rows and columns through the lattice with a Catmull-Rom spline (straight at rest). */
    _lattice(pts, color, width, dx, which) {
      const ctx = this.ctx, n = this.grid.n;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const edge = i === 0 || i === n - 1;
        if ((which === 'inner' && edge) || (which === 'outer' && !edge)) continue;
        const row = [], col = [];
        for (let j = 0; j < n; j++) { row.push(this._xy(pts[i * n + j])); col.push(this._xy(pts[j * n + i])); }
        this._spline(row, dx);
        this._spline(col, dx);
      }
      ctx.stroke();
    }

    _spline(p, dx) {
      const ctx = this.ctx;
      ctx.moveTo(p[0][0] + dx, p[0][1]);
      for (let i = 0; i < p.length - 1; i++) {
        const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
        ctx.bezierCurveTo(
          p1[0] + (p2[0] - p0[0]) / 6 + dx, p1[1] + (p2[1] - p0[1]) / 6,
          p2[0] - (p3[0] - p1[0]) / 6 + dx, p2[1] - (p3[1] - p1[1]) / 6,
          p2[0] + dx, p2[1]);
      }
    }

    /** Warped cell polygon in px, shrunk toward its centre by `inset` (fraction of the cell). */
    _quad(i, inset) {
      const q = this.grid.cellQuad(i).map((p) => [this.ox + p.x * this.s, this.oy + p.y * this.s]);
      const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      const k = 1 - inset * 2;
      return q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
    }

    _path(q) { const ctx = this.ctx; ctx.beginPath(); q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }

    _fillCell(i, color, inset) { this._path(this._quad(i, inset)); this.ctx.fillStyle = color; this.ctx.fill(); }

    _focusRing(i, color) {
      const ctx = this.ctx;
      ctx.save();
      this._path(this._quad(i, 0.07));
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = this.reduced ? 0 : -this.time * 24;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  return BoardViewShapes;
});
