/**
 * SpringGrid: the kinetic lattice behind the board. (size + 1)^2 points, each
 * tied to its rest position by a damped spring and pushed away from a pointer.
 * Works in grid units (1 = one cell) with a fixed physics step, so it behaves
 * the same at any resolution or frame rate and can be unit-tested headlessly.
 *
 *   const g = new SpringGrid({ size: 3 });
 *   g.setPointer(1.4, 1.2); g.step(dt); g.cellCenter(4) -> { x, y }
 */
JB.module('pg.kineticXox.SpringGrid', (JB) => {
  const SpringGridPhysics = JB.require('pg.kineticXox.parts.SpringGridPhysics');

  const DEFAULTS = { size: 3, hz: 120, stiffness: 432, damping: 3.7, radius: 0.87, force: 200, impulse: 2.4, maxSteps: 12 };

  class SpringGrid extends SpringGridPhysics {
    constructor(opts) {
      super();
        this.opts = Object.assign({}, DEFAULTS, opts);
      this.n = this.opts.size + 1;
      this.pointer = null;
      this._acc = 0;
      this.points = [];
      for (let r = 0; r < this.n; r++) {
        for (let c = 0; c < this.n; c++) this.points.push({ ox: c, oy: r, x: c, y: r, vx: 0, vy: 0 });
      }
    }

    configure(patch) { Object.assign(this.opts, patch); return this; }
    point(row, col) { return this.points[row * this.n + col]; }

    setPointer(x, y) { this.pointer = { x, y }; return this; }
    clearPointer() { this.pointer = null; return this; }

    /** The four (warped) corners of cell i, clockwise from top-left. */
    cellQuad(i) {
      const r = Math.floor(i / this.opts.size), c = i % this.opts.size;
      return [this.point(r, c), this.point(r, c + 1), this.point(r + 1, c + 1), this.point(r + 1, c)];
    }

    /** Warped centre of cell i (average of its corners, as in the original). */
    cellCenter(i) {
      const q = this.cellQuad(i);
      return { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 };
    }

    /** Rest-geometry hit test: which cell contains (x, y)? -1 when outside the board. */
    cellAt(x, y) {
      const s = this.opts.size;
      if (!(x >= 0 && y >= 0 && x < s && y < s)) return -1;
      return Math.floor(y) * s + Math.floor(x);
    }
  }

  SpringGrid.DEFAULTS = DEFAULTS;
  return SpringGrid;
});
