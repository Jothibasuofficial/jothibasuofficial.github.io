/** Unit tests: shared runtime, store. */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../helpers/jb');

test('Store: namespacing, JSON round-trip, update and fallback', () => {
  const mem = new Map();
  const backend = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const s = new JB.core.Store('ns', backend);
  assert.equal(s.get('missing', 7), 7);
  s.set('obj', { a: [1, 2] });
  assert.deepEqual(s.get('obj'), { a: [1, 2] });
  assert.ok(mem.has('ns:obj'));
  assert.equal(s.update('n', (v) => v + 1, 0), 1);
  s.remove('obj');
  assert.equal(s.get('obj', null), null);
  const raw = new JB.core.Store('', backend);
  raw.set('jb-portfolio-theme', 'dark');
  assert.equal(mem.get('jb-portfolio-theme'), 'dark');
});

test('math: clamp, lerp, mapRange, round', () => {
  const m = JB.math;
  assert.equal(m.clamp(5, 0, 3), 3);
  assert.equal(m.lerp(0, 10, 0.25), 2.5);
  assert.equal(m.mapRange(5, 0, 10, 100, 200), 150);
  assert.equal(m.mapRange(20, 0, 10, 0, 1, true), 1);
  assert.equal(m.round(1.23456, 2), 1.23);
});

test('math: damp converges and is frame-rate independent', () => {
  const m = JB.math;
  let a = 0, b = 0;
  for (let i = 0; i < 60; i++) a = m.damp(a, 1, 10, 1 / 60);
  for (let i = 0; i < 30; i++) b = m.damp(b, 1, 10, 1 / 30);
  assert.ok(Math.abs(a - b) < 1e-9);
  assert.ok(a > 0.99);
});

test('math: spring settles on its target', () => {
  let s = { x: 0, v: 0 };
  for (let i = 0; i < 600; i++) s = JB.math.spring(s.x, s.v, 10, 120, 14, 1 / 60);
  assert.ok(Math.abs(s.x - 10) < 0.01);
});

test('math: rng is deterministic per seed and in [0,1)', () => {
  const a = JB.math.rng(42), b = JB.math.rng(42), c = JB.math.rng(43);
  const xs = Array.from({ length: 100 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 100 }, () => b()));
  assert.notEqual(xs[0], c());
  assert.ok(xs.every((x) => x >= 0 && x < 1));
});
