/** Unit tests: attention-sandbox, tokenizer. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { tokenizer, config, patterns, linalg, close } = require('./support');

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
