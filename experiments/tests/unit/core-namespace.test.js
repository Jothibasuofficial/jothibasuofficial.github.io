/** Unit tests: shared runtime, namespace. */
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
