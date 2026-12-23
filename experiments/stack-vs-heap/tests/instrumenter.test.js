/** Unit tests: stack-vs-heap, instrumenter. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { instrumenter, run, slots, presets, config } = require('./support');

test('instrumenter: one trace per statement; multi-line literals stay one chunk', () => {
  const r = instrumenter.instrument('let a = {\n  x: [1,\n    2]\n};\nlet b = a;');
  const stmts = r.chunks.filter((c) => c.kind === 'stmt');
  assert.deepEqual(stmts.map((c) => [c.line, c.endLine]), [[1, 4], [5, 5]]);
  assert.match(r.code, /^'use strict';/);
});

test('instrumenter: functions get frames, control blocks are traced inside, returns are captured', () => {
  const r = instrumenter.instrument('function f(n) {\n  if (n > 1) {\n    n--;\n  }\n  return n;\n}\nlet v = f(3);');
  assert.ok(r.chunks.some((c) => c.kind === 'call' && c.label === 'f(n)'));
  assert.ok(r.chunks.some((c) => c.kind === 'return' && c.line === 5));
  assert.ok(r.chunks.some((c) => c.kind === 'stmt' && c.line === 3));
  assert.deepEqual(r.chunks[0].hoisted, ['f']);
  assert.match(r.code, /finally\{__rt\.leave\(\)\}/);
});

test('instrumenter: chained calls, else, braceless if and ASI-joined lines are not split', () => {
  ['let a = [3, 1]\n  .map((x) => x * 2)\n  .sort();', 'let y;\nif (true) y = 1;\nelse y = 2;', 'let z = 0;\nif (z === 0)\n  z = 5;\nlet w = z;'].forEach((src) => {
    const t = run(src);
    assert.equal(t.ok, true, src);
  });
  assert.equal(slots(run('let z = 0;\nif (z === 0)\n  z = 5;\nlet w = z;').steps.at(-1)).w, '5');
});

/* ---------------------------------------------------------------- tracer */
test('tracer: primitives are copied by value', () => {
  const t = run(presets.byId('primitives').code);
  assert.deepEqual(slots(t.steps.at(-1)), { a: '10', b: '5' });
  assert.equal(t.steps.at(-1).order.length, 0, 'no heap objects');
});

test('tracer: references share one heap object and mutation is visible', () => {
  const t = run(presets.byId('references').code);
  const last = t.steps.at(-1);
  assert.deepEqual(slots(last), { x: '#1', y: '#1' });
  assert.equal(last.heap[1].label, 'Array(4)');
  assert.deepEqual(last.heap[1].fields.map((f) => f.value.display), ['1', '2', '3', '4']);
  assert.equal(t.steps[2].heap[1].label, 'Array(3)', 'earlier snapshots are immutable');
});

test('tracer: === on objects compares addresses', () => {
  const s = slots(run(presets.byId('equality').code).steps.at(-1));
  assert.equal(s.sameContent, 'false');
  assert.equal(s.sameObject, 'true');
});

test('tracer: deterministic ids and 16-byte aligned heap addresses', () => {
  const a = run(presets.byId('deepNested').code), b = run(presets.byId('deepNested').code);
  assert.deepEqual(a.steps.at(-1), b.steps.at(-1));
  const addrs = Object.values(a.steps.at(-1).heap).map((n) => parseInt(n.address, 16));
  addrs.forEach((x) => { assert.equal(x % 16, 0); assert.ok(x >= config.memory.heapBase); });
  assert.deepEqual(a.steps.at(-1).depth, { 1: 1, 2: 2, 3: 1 });
});
