/** Unit tests: shared runtime, math. */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../helpers/jb');

test('math: softmax sums to 1, is order preserving and temperature sharpens', () => {
  const p = JB.math.softmax([1, 2, 3]);
  assert.ok(Math.abs(p.reduce((s, x) => s + x, 0) - 1) < 1e-12);
  assert.ok(p[2] > p[1] && p[1] > p[0]);
  assert.ok(JB.math.softmax([1, 2, 3], 0.1)[2] > p[2]);
  assert.deepEqual(JB.math.softmax([1000, 1000]), [0.5, 0.5]); // numerically stable
});

test('math: formatting helpers', () => {
  assert.equal(JB.math.formatNumber(1234567), '1,234,567');
  assert.equal(JB.math.formatNumber(3.14159, 2), '3.14');
  assert.equal(JB.math.formatBytes(1536), '1.5 KB');
  assert.equal(JB.math.formatBytes(10 * 1024 * 1024), '10 MB');
  assert.equal(JB.math.pad(7), '07');
  for (const k of Object.keys(JB.math.ease)) { assert.ok(Math.abs(JB.math.ease[k](0)) < 1e-9, k); assert.ok(Math.abs(JB.math.ease[k](1) - 1) < 1e-9, k); }
});
