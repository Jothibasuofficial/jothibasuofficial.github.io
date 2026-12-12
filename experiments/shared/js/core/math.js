/**
 * Pure numeric helpers shared by simulations and motion. No DOM, fully tested.
 */
(function (JB) {
  'use strict';
  var api = JB.module('math', function () {
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    /** Frame-rate independent smoothing toward a target (lambda ~ 8-20). */
    const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
    const mapRange = (v, inMin, inMax, outMin, outMax, doClamp) => {
      const t = inMax === inMin ? 0 : (v - inMin) / (inMax - inMin);
      return lerp(outMin, outMax, doClamp ? clamp(t, 0, 1) : t);
    };
    const round = (v, dp) => { const f = Math.pow(10, dp || 0); return Math.round(v * f) / f; };

    /** One semi-implicit Euler step of a damped spring. Returns new {x, v}. */
    function spring(x, v, target, stiffness, damping, dt) {
      const a = -stiffness * (x - target) - damping * v;
      const nv = v + a * dt;
      return { x: x + nv * dt, v: nv };
    }

    const ease = {
      linear: (t) => t,
      inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      outCubic: (t) => 1 - Math.pow(1 - t, 3),
      outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    };

    /** Deterministic PRNG (mulberry32) so simulations and tests are reproducible. */
    function rng(seed) {
      let a = (seed >>> 0) || 0x9e3779b9;
      return function () {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    /** Numerically stable softmax. */
    function softmax(xs, temperature) {
      const T = temperature || 1;
      const m = Math.max.apply(null, xs);
      const ex = xs.map((x) => Math.exp((x - m) / T));
      const sum = ex.reduce((s, x) => s + x, 0);
      return ex.map((x) => x / sum);
    }

    const formatNumber = (n, dp) => Number(n).toLocaleString('en-US', { maximumFractionDigits: dp == null ? 0 : dp, minimumFractionDigits: dp || 0 });
    const formatBytes = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; let v = Math.abs(b); while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; } return (b < 0 ? '-' : '') + round(v, v < 10 && i ? 1 : 0) + ' ' + u[i]; };
    const pad = (n, w) => String(n).padStart(w || 2, '0');

    return { clamp, lerp, damp, mapRange, round, spring, ease, rng, softmax, formatNumber, formatBytes, pad };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
