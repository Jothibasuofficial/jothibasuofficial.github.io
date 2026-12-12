/**
 * Burst: a tiny deterministic particle system for the win confetti.
 * Pure numbers in, pure numbers out; the renderer decides what a particle looks like.
 *
 *   const b = new Burst({ rng: JB.math.rng(1) });
 *   b.spawn(x, y, { count: 60, speed: 400, gravity: 900 }); b.step(dt); b.items
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.Burst', function () {
    class Burst {
      constructor(opts) {
        const o = opts || {};
        this.rng = o.rng || Math.random;
        this.max = o.max || 500;
        this.items = [];
      }

      spawn(x, y, opts) {
        const o = Object.assign({ count: 40, speed: 360, spread: Math.PI * 2, angle: -Math.PI / 2, gravity: 900, drag: 2.2, ttl: 1.4, size: 7, colors: 4 }, opts);
        const r = this.rng;
        for (let i = 0; i < o.count; i++) {
          const a = o.angle + (r() - 0.5) * o.spread;
          const sp = o.speed * (0.35 + r() * 0.85);
          this.items.push({
            x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            rot: r() * Math.PI * 2, vr: (r() - 0.5) * 14,
            size: o.size * (0.55 + r() * 0.8), life: 0, ttl: o.ttl * (0.6 + r() * 0.6),
            gravity: o.gravity, drag: o.drag, color: Math.floor(r() * o.colors), shape: r() < 0.6 ? 0 : 1,
          });
        }
        if (this.items.length > this.max) this.items.splice(0, this.items.length - this.max);
        return this;
      }

      step(dt) {
        if (!this.items.length) return 0;
        this.items = this.items.filter((p) => {
          p.life += dt;
          if (p.life >= p.ttl) return false;
          const k = Math.exp(-p.drag * dt);
          p.vx *= k;
          p.vy = p.vy * k + p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          return true;
        });
        return this.items.length;
      }

      /** 1 at birth, fading to 0 at end of life. */
      static alpha(p) { const t = p.life / p.ttl; return t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; }

      get alive() { return this.items.length; }
      clear() { this.items.length = 0; return this; }
    }
    return Burst;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
