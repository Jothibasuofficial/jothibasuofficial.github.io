/** Unit tests: shared core (Emitter, Component, Store, math). */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../helpers/jb');

test('namespace: module() is idempotent and require() fails loudly', () => {
  const a = JB.module('test.thing', () => ({ v: 1 }));
  const b = JB.module('test.thing', () => ({ v: 2 }));
  assert.equal(a, b);
  assert.equal(JB.require('test.thing').v, 1);
  assert.throws(() => JB.require('nope.missing'), /Missing module "nope.missing"/);
});

test('Emitter: on/emit/off/once and wildcard', () => {
  const e = new JB.core.Emitter();
  const got = [];
  const off = e.on('x', (v) => got.push('x' + v));
  e.once('x', (v) => got.push('once' + v));
  e.on('*', (m) => got.push('*' + m.type));
  assert.equal(e.emit('x', 1), 2);
  e.emit('x', 2);
  off();
  e.emit('x', 3);
  assert.deepEqual(got, ['x1', 'once1', '*x', 'x2', '*x', '*x']);
  assert.equal(e.listenerCount('x'), 0);
  assert.throws(() => e.on('x', null), TypeError);
});

test('Emitter: a throwing listener does not stop the others', () => {
  const e = new JB.core.Emitter();
  const orig = console.error; console.error = () => {};
  let ran = false;
  e.on('x', () => { throw new Error('boom'); });
  e.on('x', () => { ran = true; });
  e.emit('x');
  console.error = orig;
  assert.ok(ran);
});

test('Component: defaults inherit down the class chain and options win', () => {
  class A extends JB.core.Component { static defaults = { a: 1, shared: 'a' }; }
  class B extends A { static defaults = { b: 2, shared: 'b' }; }
  const c = new B(null, { c: 3 });
  assert.deepEqual(c.opts, { a: 1, shared: 'b', b: 2, c: 3 });
});

test('Component: mount runs init once; destroy releases every tracked resource', () => {
  let inits = 0, released = 0;
  class C extends JB.core.Component {
    init() { inits++; this.addCleanup(() => released++); this.subscribe(src, 'e', () => {}); this.later(() => { throw new Error('should be cleared'); }, 10); }
  }
  const src = new JB.core.Emitter();
  const c = new C(null).mount();
  c.mount();
  assert.equal(inits, 1);
  assert.equal(src.listenerCount('e'), 1);
  c.destroy();
  assert.equal(released, 1);
  assert.equal(src.listenerCount('e'), 0);
  assert.equal(c.mounted, false);
});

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
