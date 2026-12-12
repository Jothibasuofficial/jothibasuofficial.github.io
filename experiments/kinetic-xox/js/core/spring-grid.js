/**
 * SpringGrid: the kinetic lattice behind the board. (size + 1)^2 points, each
 * tied to its rest position by a damped spring and pushed away from a pointer.
 * Works in grid units (1 = one cell) with a fixed physics step, so it behaves
 * the same at any resolution or frame rate and can be unit-tested headlessly.
 *
 *   const g = new SpringGrid({ size: 3 });
 *   g.setPointer(1.4, 1.2); g.step(dt); g.cellCenter(4) -> { x, y }
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.SpringGrid', function (JB) {
    const { spring } = JB.require('math');

    const DEFAULTS = { size: 3, hz: 120, stiffness: 432, damping: 3.7, radius: 0.87, force: 200, impulse: 2.4, maxSteps: 12 };

    class SpringGrid {
      constructor(opts) {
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

      /** Instant radial kick (a mark landing, a reset shockwave). */
      impulse(x, y, strength, radius) {
        const s = strength == null ? this.opts.impulse : strength;
        const rad = radius || 1.4;
        this.points.forEach((p) => {
          const dx = p.x - x, dy = p.y - y;
          const d = Math.hypot(dx, dy);
          if (d >= rad || d < 1e-6) return;
          const f = (1 - d / rad) * s;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        });
        return this;
      }

      /** Advance by dt seconds using fixed sub-steps. Returns the number of sub-steps taken. */
      step(dt) {
        const h = 1 / this.opts.hz;
        this._acc = Math.min(this._acc + Math.max(0, dt || 0), h * this.opts.maxSteps);
        let n = 0;
        while (this._acc >= h - 1e-9) { this._sub(h); this._acc -= h; n++; }
        return n;
      }

      _sub(h) {
        const o = this.opts, P = this.pointer;
        for (const p of this.points) {
          if (P) {
            const dx = p.x - P.x, dy = p.y - P.y;
            const d = Math.hypot(dx, dy);
            if (d < o.radius && d > 1e-6) {
              const f = (1 - d / o.radius) * o.force * h;
              p.vx += (dx / d) * f;
              p.vy += (dy / d) * f;
            }
          }
          const sx = spring(p.x, p.vx, p.ox, o.stiffness, o.damping, h);
          const sy = spring(p.y, p.vy, p.oy, o.stiffness, o.damping, h);
          p.x = sx.x; p.vx = sx.v; p.y = sy.x; p.vy = sy.v;
        }
      }

      /** Total kinetic + spring energy (per unit mass). 0 at rest. */
      energy() {
        const k = this.opts.stiffness;
        return this.points.reduce((e, p) => {
          const dx = p.x - p.ox, dy = p.y - p.oy;
          return e + 0.5 * (p.vx * p.vx + p.vy * p.vy) + 0.5 * k * (dx * dx + dy * dy);
        }, 0);
      }

      maxDisplacement() { return this.points.reduce((m, p) => Math.max(m, Math.hypot(p.x - p.ox, p.y - p.oy)), 0); }

      /** Snap every point back to rest. */
      settle() { this.points.forEach((p) => { p.x = p.ox; p.y = p.oy; p.vx = 0; p.vy = 0; }); this._acc = 0; return this; }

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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
