/**
 * Unit tests for the attention sandbox data + core layers (node:test).
 *   node --test attention-sandbox/tests/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
['data/config', 'data/heads', 'data/presets', 'data/lexicon', 'core/tokenizer', 'core/linalg', 'core/patterns', 'core/embeddings', 'core/attention', 'core/model']
  .forEach((f) => require('../js/' + f + '.js'));

const NS = JB.pg.attentionSandbox;
const { config, heads, presets, tokenizer, linalg, patterns, embeddings, attention, AttentionModel } = NS;
const texts = (r) => r.tokens.map((t) => t.text);
const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) < (eps || 1e-9), (msg || '') + ` expected ${b}, got ${a}`);
const assertStochastic = (W, label) => W.forEach((row, i) => {
  row.forEach((w) => assert.ok(w >= 0 && w <= 1, `${label} row ${i} has weight ${w}`));
  close(row.reduce((a, b) => a + b, 0), 1, 1e-9, `${label} row ${i} sum`);
});

/* ---------- data ---------- */
test('data: every head has copy, an icon and a unique shortcut key', () => {
  const keys = new Set();
  heads.HEADS.forEach((h) => {
    assert.ok(h.name && h.hint && h.icon && h.how && h.analogy.title && h.analogy.text, h.id);
    keys.add(h.key);
  });
  assert.equal(keys.size, heads.HEADS.length);
  assert.deepEqual(heads.PATTERN_IDS, ['syntactic', 'semantic', 'positional', 'random']);
  assert.ok(heads.INTRO.includes('cocktail party'));
});

test('data: presets are unique, non-empty and fit the token cap', () => {
  assert.equal(new Set(presets.map((p) => p.id)).size, presets.length);
  assert.equal(presets[0].text, config.DEFAULT_TEXT);
  presets.forEach((p) => config.TOKENIZERS.forEach((t) => {
    const r = tokenizer.tokenize(p.text, t.id);
    assert.ok(r.tokens.length > 0 && !r.truncated, `${p.id}/${t.id}`);
  }));
});

/* ---------- tokenizer ---------- */
test('tokenizer: word mode splits on any whitespace and keeps punctuation attached', () => {
  assert.deepEqual(texts(tokenizer.tokenize('The heavy keys opened the dark lock')), ['The', 'heavy', 'keys', 'opened', 'the', 'dark', 'lock']);
  assert.deepEqual(texts(tokenizer.tokenize('  hello\t\n world,  ok!  ')), ['hello', 'world,', 'ok!']);
});

test('tokenizer: empty, whitespace-only and nullish input give zero tokens', () => {
  ['', '   ', '\n\t', null, undefined].forEach((v) => {
    const r = tokenizer.tokenize(v, 'word');
    assert.equal(r.tokens.length, 0);
    assert.equal(r.truncated, false);
  });
});

test('tokenizer: punct mode separates punctuation, keeps contractions, handles unicode', () => {
  assert.deepEqual(texts(tokenizer.tokenize("Don't stop, ok?! café 42", 'punct')), ["Don't", 'stop', ',', 'ok', '?', '!', 'café', '42']);
  assert.deepEqual(texts(tokenizer.tokenize('hi 👋 there', 'punct')), ['hi', '👋', 'there']);
});

test('tokenizer: subword mode keeps known words whole and splits rare ones into ## pieces', () => {
  assert.deepEqual(texts(tokenizer.tokenize('Unbelievably, tokenization works', 'subword')), ['Un', '##believ', '##ably', ',', 'token', '##ization', 'works']);
  assert.deepEqual(texts(tokenizer.tokenize('programmer glass keys', 'subword')), ['programmer', 'glass', 'keys']);
  const r = tokenizer.tokenize('Unbelievably', 'subword');
  assert.deepEqual(r.tokens.map((t) => t.piece), [false, true, true]);
  assert.ok(r.tokens.every((t) => t.word === 'unbelievably'));
});

test('tokenizer: offsets point back into the source text', () => {
  const src = '  Unbelievably,   transformers learned!';
  ['word', 'punct', 'subword'].forEach((mode) => tokenizer.tokenize(src, mode).tokens.forEach((t) => {
    assert.equal(src.slice(t.start, t.end), t.text.replace(/^##/, ''), `${mode}: ${t.text}`);
  }));
});

test('tokenizer: caps at MAX_TOKENS, reports the total, re-indexes from 0', () => {
  const r = tokenizer.tokenize(Array.from({ length: 40 }, (_, i) => 'w' + i).join(' '));
  assert.equal(r.tokens.length, config.MAX_TOKENS);
  assert.equal(r.total, 40);
  assert.equal(r.truncated, true);
  assert.deepEqual(r.tokens.map((t) => t.index), [...Array(config.MAX_TOKENS).keys()]);
});

test('tokenizer: ids are stable, case-insensitive and inside the toy vocabulary', () => {
  const a = tokenizer.tokenize('Lock lock LOCK').tokens.map((t) => t.id);
  assert.equal(new Set(a).size, 1);
  assert.ok(a[0] >= 0 && a[0] < config.VOCAB_SIZE);
  assert.equal(tokenizer.hash('abc'), tokenizer.hash('abc'));
  assert.notEqual(tokenizer.hash('abc'), tokenizer.hash('abd'));
  assert.equal(tokenizer.tokenize('x', 'nonsense').mode, 'word');
});

/* ---------- patterns ---------- */
test('patterns: toy part-of-speech tagging with suffix fallback', () => {
  assert.equal(patterns.posOf('The'), 'det');
  assert.equal(patterns.posOf('keys'), 'noun');
  assert.equal(patterns.posOf('opened'), 'verb');
  assert.equal(patterns.posOf('lock.'), 'noun');
  assert.equal(patterns.posOf('zorbingly'), 'adv');
  assert.equal(patterns.posOf('blorped'), 'verb');
  assert.equal(patterns.posOf(','), 'punct');
  assert.deepEqual(patterns.groupsOf('bank').sort(), ['money', 'water']);
});

/* ---------- linear algebra ---------- */
test('linalg: matmul, cosine and a deterministic gaussian', () => {
  assert.deepEqual(linalg.matmul([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[19, 22], [43, 50]]);
  close(linalg.cosine([1, 0], [0, 1]), 0);
  close(linalg.cosine([2, 2], [1, 1]), 1);
  assert.deepEqual(linalg.gaussian(7, 5), linalg.gaussian(7, 5));
  assert.equal(linalg.gaussian(7, 5).length, 5);
});

test('linalg: pca2 handles 0, 1 and many points and stays in [-1, 1]', () => {
  assert.deepEqual(linalg.pca2([]), []);
  assert.deepEqual(linalg.pca2([[1, 2, 3]]), [[0, 0]]);
  const pts = linalg.pca2([[0, 0, 0], [10, 0, 0], [0, 1, 0], [10, 1, 0]]);
  pts.forEach(([x, y]) => assert.ok(Math.abs(x) <= 1 + 1e-9 && Math.abs(y) <= 1 + 1e-9));
  // The 10-unit axis dominates PC1: points split by x first.
  assert.ok(pts[0][0] * pts[1][0] < 0);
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

test('model: deterministic: two instances agree bit-for-bit', () => {
  const a = new AttentionModel({ text: 'The cat sat on the mat because it was tired', head: 'random' });
  const b = new AttentionModel({ text: 'The cat sat on the mat because it was tired', head: 'random' });
  assert.deepEqual(a.result.weights, b.result.weights);
  assert.deepEqual(a.result.map, b.result.map);
  assert.deepEqual(a.result.output, b.result.output);
  assert.equal(a.toCSV(), b.toCSV());
});

test('model: positional head matches the original rule (2.5 neighbours, 1.0 self, 0.1 rest)', () => {
  const m = new AttentionModel({ head: 'positional' });
  const expected = JB.math.softmax([2.5, 1.0, 2.5, 0.1, 0.1, 0.1, 0.1]); // row for token 1 of 7
  m.result.weights[1].forEach((w, j) => close(w, expected[j], 1e-12));
});

test('model: grammar head links nouns to verbs and modifiers to their nouns', () => {
  const m = new AttentionModel({ head: 'syntactic' });
  const top = (i) => m.rowStats(i, 1).top[0].token.text;
  assert.equal(top(2), 'opened'); // keys -> opened
  assert.equal(top(6), 'opened'); // lock -> opened
  assert.equal(top(1), 'keys');   // heavy -> keys
  assert.equal(top(5), 'lock');   // dark -> lock
});

test('model: semantic head resolves "it" to "cat" and groups the unlock story', () => {
  const m = new AttentionModel({ text: 'The cat sat on the mat because it was tired', head: 'semantic' });
  const it = m.result.tokens.findIndex((t) => t.text === 'it');
  assert.equal(m.rowStats(it, 1).top[0].token.text, 'cat');
  m.set({ text: config.DEFAULT_TEXT });
  const row = m.result.weights[2]; // keys
  close(row[3], row[6], 1e-12, 'keys attends equally to opened and lock');
  assert.ok(row[3] > row[0] * 5);
});

test('model: the mean head is the element-wise average of the four heads', () => {
  const m = new AttentionModel({ head: 'mean' });
  const r = m.result;
  r.weights.forEach((row, i) => row.forEach((w, j) => {
    close(w, heads.PATTERN_IDS.reduce((s, h) => s + r.heads[h].weights[i][j], 0) / 4, 1e-12);
  }));
});

test('model: set() emits change only for real changes and normalises input', () => {
  const m = new AttentionModel();
  const seen = [];
  m.on('change', (e) => seen.push(e.changed));
  assert.equal(m.set({ text: config.DEFAULT_TEXT }), false);
  assert.equal(m.set({ head: 'nope', temperature: 99 }), true);
  assert.equal(m.state.head, 'syntactic');
  assert.equal(m.state.temperature, config.TEMPERATURE.max);
  assert.deepEqual(seen, [['temperature']]);
  m.set({ temperature: 'abc', text: 'x'.repeat(500) });
  assert.equal(m.state.temperature, 1);
  assert.equal(m.state.text.length, config.MAX_CHARS);
  m.reset();
  assert.deepEqual(m.state, AttentionModel.DEFAULTS);
});

test('model: rowStats, output shape, CSV export and pipeline plan', () => {
  const m = new AttentionModel();
  const s = m.rowStats(2);
  close(s.sum, 1, 1e-9);
  assert.equal(s.top.length, 5);
  assert.ok(s.top[0].w >= s.top[1].w);
  close(s.maxEntropy, Math.log2(7));
  assert.equal(m.result.output.length, 7);
  assert.equal(m.result.output[0].length, config.D_K);
  assert.equal(m.rowStats(99), null);
  const csv = m.toCSV().split('\n');
  assert.equal(csv.length, 8);
  assert.equal(csv[0], 'query \\ key,The,heavy,keys,opened,the,dark,lock');
  csv.slice(1).forEach((line) => close(line.split(',').slice(1).reduce((a, b) => a + +b, 0), 1, 1e-3));
  assert.match(new AttentionModel({ text: 'a, "b"' }).toCSV(), /"b"""/);
  const plan = m.pipelinePlan();
  assert.deepEqual(plan.map((p) => p.progress), [10, 40, 75, 100]);
  assert.ok(plan.every((p) => p.logs.length > 0));
  m.set({ text: '   ' });
  assert.equal(m.pipelinePlan(), null);
  assert.equal(m.meanEntropy(), 0);
});

test('model: the untrained head is a real softmax(Q·Kᵀ/√d_k)', () => {
  const m = new AttentionModel({ head: 'random', temperature: 0.5 });
  const r = m.result;
  const S = r.Q.map((q) => r.K.map((k) => linalg.dot(q, k) / Math.sqrt(config.D_K)));
  r.weights.forEach((row, i) => row.forEach((w, j) => close(w, JB.math.softmax(S[i], 0.5)[j], 1e-12)));
});
