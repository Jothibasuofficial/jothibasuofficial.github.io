/**
 * Scaled dot-product attention, the core of a transformer:
 *   Attention(Q, K, V) = softmax(Q·Kᵀ / √d_k) · V
 * plus the helpers the UI reads (temperature, causal mask, entropy, mean of heads).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.attentionSandbox.attention', function (JB) {
    const la = JB.require('pg.attentionSandbox.linalg');

    /** Q·Kᵀ / √d_k  (n x n). */
    function scaledScores(Q, K) {
      const dk = Q.length ? Q[0].length : 1;
      const s = 1 / Math.sqrt(dk);
      return Q.map((q) => K.map((k) => la.dot(q, k) * s));
    }

    /**
     * Row-wise softmax with temperature T (divides the logits) and an optional
     * causal mask (query i may only see keys j <= i, as in GPT-style decoders).
     */
    function weights(scores, opts) {
      const T = Math.max((opts && opts.temperature) || 1, 1e-3);
      const causal = !!(opts && opts.causal);
      return scores.map((row, i) => {
        const masked = causal ? row.map((v, j) => (j > i ? -Infinity : v)) : row;
        return JB.math.softmax(masked, T);
      });
    }

    /** A·V: each output row is the attention-weighted mix of value vectors. */
    const apply = (A, V) => la.matmul(A, V);

    /** Shannon entropy of a probability row, in bits (0 = laser focus, log2 n = uniform). */
    const entropy = (row) => row.reduce((h, p) => (p > 0 ? h - p * Math.log2(p) : h), 0);

    /** Element-wise mean of equally sized matrices. */
    function mean(mats) {
      if (!mats.length) return [];
      return mats[0].map((row, i) => row.map((_, j) => mats.reduce((s, M) => s + M[i][j], 0) / mats.length));
    }

    /** Indices of the k largest values in a row, highest first. */
    function topK(row, k) {
      return row.map((w, j) => ({ j, w })).sort((a, b) => b.w - a.w || a.j - b.j).slice(0, k);
    }

    return { scaledScores, weights, apply, entropy, mean, topK };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
