/** Unit tests: attention-sandbox, embeddings. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { close, embeddings, tokenizer, linalg, attention, heads, presets, AttentionModel } = require('./support');

const assertStochastic = (W, label) => W.forEach((row, i) => {
  row.forEach((w) => assert.ok(w >= 0 && w <= 1, `${label} row ${i} has weight ${w}`));
  close(row.reduce((a, b) => a + b, 0), 1, 1e-9, `${label} row ${i} sum`);
});

/* ---------- embeddings ---------- */
test('embeddings: sinusoidal positions follow the Vaswani formula', () => {
  const pe0 = embeddings.positional(0, 8);
  assert.deepEqual(pe0, [0, 1, 0, 1, 0, 1, 0, 1]);
  const pe3 = embeddings.positional(3, 8);
  close(pe3[0], Math.sin(3));
  close(pe3[3], Math.cos(3 / Math.pow(10000, 2 / 8)));
});

test('embeddings: identical tokens share a vector; themed words sit closer than unrelated ones', () => {
  const toks = tokenizer.tokenize('keys lock banana keys').tokens;
  const { E, X } = embeddings.embed(toks);
  assert.deepEqual(E[0], E[3]);
  assert.notDeepEqual(X[0], X[3], 'positional encoding must tell repeated words apart');
  assert.ok(linalg.cosine(E[0], E[1]) > linalg.cosine(E[0], E[2]));
});

/* ---------- attention ---------- */
test('attention: scaled scores divide Q·Kᵀ by √d_k', () => {
  const S = attention.scaledScores([[1, 0, 0, 0]], [[2, 0, 0, 0], [0, 1, 0, 0]]);
  assert.deepEqual(S, [[1, 0]]);
});

test('attention: softmax rows sum to 1; causal mask zeroes the future', () => {
  const S = [[1, 2, 3], [0, 0, 0], [5, -5, 1]];
  assertStochastic(attention.weights(S), 'plain');
  const C = attention.weights(S, { causal: true });
  assertStochastic(C, 'causal');
  assert.deepEqual(C[0], [1, 0, 0]);
  assert.equal(C[1][2], 0);
});

test('attention: temperature sharpens (T<1) and flattens (T>1)', () => {
  const row = [[1, 2, 3, 0.5]];
  const H = (T) => attention.entropy(attention.weights(row, { temperature: T })[0]);
  assert.ok(H(0.25) < H(1));
  assert.ok(H(1) < H(3));
  close(attention.entropy([0.25, 0.25, 0.25, 0.25]), 2);
  assert.equal(attention.entropy([1, 0, 0]), 0);
});

/* ---------- model ---------- */
test('model: every head produces row-stochastic weights for every preset, tokenizer, T and mask', () => {
  const m = new AttentionModel();
  presets.forEach((p) => ['word', 'subword'].forEach((tk) => [0.1, 1, 3].forEach((T) => [false, true].forEach((causal) => {
    m.set({ text: p.text, tokenizer: tk, temperature: T, causal });
    const r = m.result;
    heads.ids().forEach((h) => assertStochastic(r.heads[h].weights, `${p.id}/${tk}/T${T}/${causal}/${h}`));
    if (causal) r.weights.forEach((row, i) => row.forEach((w, j) => { if (j > i) assert.equal(w, 0); }));
  }))));
});
