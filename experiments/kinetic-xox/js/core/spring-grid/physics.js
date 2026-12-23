/** Pushing and settling. */
JB.module('pg.kineticXox.parts.SpringGridPhysics', (JB) => {
  const { spring } = JB.require('math');

  class SpringGridPhysics {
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
  }

  return SpringGridPhysics;
});
