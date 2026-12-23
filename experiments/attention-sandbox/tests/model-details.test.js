/** Unit tests: attention-sandbox, model details. */
const test = require('node:test');
const { JB, config, linalg, AttentionModel, close } = require('./support');

test('model: the untrained head is a real softmax(Q·Kᵀ/√d_k)', () => {
  const m = new AttentionModel({ head: 'random', temperature: 0.5 });
  const r = m.result;
  const S = r.Q.map((q) => r.K.map((k) => linalg.dot(q, k) / Math.sqrt(config.D_K)));
  r.weights.forEach((row, i) => row.forEach((w, j) => close(w, JB.math.softmax(S[i], 0.5)[j], 1e-12)));
});
