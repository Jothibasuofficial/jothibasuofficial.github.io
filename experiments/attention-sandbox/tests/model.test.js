/** Unit tests: attention-sandbox, model. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { AttentionModel, JB, close, config, heads } = require('./support');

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
