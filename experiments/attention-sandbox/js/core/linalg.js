/**
 * Tiny dense linear algebra on plain arrays (row-major number[][]).
 * Enough for a 24-token, 16-dimension toy transformer; no allocation tricks.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.linalg', function (JB) {
    const zeros = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
    const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
    const norm = (a) => Math.sqrt(dot(a, a));
    const add = (a, b) => a.map((v, i) => v + b[i]);
    const scale = (a, k) => a.map((v) => v * k);
    const cosine = (a, b) => { const d = norm(a) * norm(b); return d ? dot(a, b) / d : 0; };
    const transpose = (M) => (M.length ? M[0].map((_, j) => M.map((row) => row[j])) : []);

    /** A (n x k) · B (k x m) -> n x m */
    function matmul(A, B) {
      const n = A.length, k = B.length, m = k ? B[0].length : 0;
      const C = zeros(n, m);
      for (let i = 0; i < n; i++) for (let p = 0; p < k; p++) { const a = A[i][p]; if (a) for (let j = 0; j < m; j++) C[i][j] += a * B[p][j]; }
      return C;
    }

    /** Deterministic standard-normal vector (Box-Muller over JB.math.rng). */
    function gaussian(seed, d, sd) {
      const r = JB.math.rng(seed);
      const out = new Array(d);
      for (let i = 0; i < d; i += 2) {
        const u = Math.max(r(), 1e-12), v = r();
        const mag = Math.sqrt(-2 * Math.log(u)) * (sd == null ? 1 : sd);
        out[i] = mag * Math.cos(2 * Math.PI * v);
        if (i + 1 < d) out[i + 1] = mag * Math.sin(2 * Math.PI * v);
      }
      return out;
    }

    /**
     * Project rows onto their top-2 principal components (power iteration with
     * deflation, deterministic start). Returns [[x, y], ...]; each axis rescaled to [-1, 1].
     */
    function pca2(rows) {
      const n = rows.length;
      if (!n) return [];
      const d = rows[0].length;
      const mean = new Array(d).fill(0);
      rows.forEach((r) => r.forEach((v, j) => { mean[j] += v / n; }));
      const X = rows.map((r) => r.map((v, j) => v - mean[j]));
      let C = zeros(d, d);
      X.forEach((r) => { for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) C[a][b] += r[a] * r[b]; });
      const comps = [];
      for (let c = 0; c < 2; c++) {
        let v = new Array(d).fill(0).map((_, j) => 1 / Math.sqrt(d) + (j === c ? 0.5 : 0));
        let lambda = 0;
        for (let it = 0; it < 80; it++) {
          const w = C.map((row) => dot(row, v));
          const len = norm(w);
          if (len < 1e-12) { lambda = 0; break; }
          v = w.map((x) => x / len);
          lambda = len;
        }
        // Sign convention: largest-magnitude component positive, so the layout does not mirror between renders.
        let big = 0;
        v.forEach((x, j) => { if (Math.abs(x) > Math.abs(v[big])) big = j; });
        if (v[big] < 0) v = v.map((x) => -x);
        comps.push({ v, lambda });
        C = C.map((row, a) => row.map((val, b) => val - lambda * v[a] * v[b]));
      }
      const pts = X.map((r) => comps.map((c) => (c.lambda > 1e-9 ? dot(r, c.v) : 0)));
      // Centre each axis on its range and rescale it to [-1, 1] so the cloud fills the plot.
      const fit = [0, 1].map((a) => {
        const vals = pts.map((p) => p[a]);
        const lo = Math.min(...vals), hi = Math.max(...vals);
        return { mid: (lo + hi) / 2, half: (hi - lo) / 2 };
      });
      return pts.map((p) => fit.map((f, a) => (f.half > 1e-9 ? (p[a] - f.mid) / f.half : 0)));
    }

    return { zeros, dot, norm, add, scale, cosine, transpose, matmul, gaussian, pca2 };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
