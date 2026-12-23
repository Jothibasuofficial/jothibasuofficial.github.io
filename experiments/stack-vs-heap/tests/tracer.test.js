/** Unit tests: stack-vs-heap, tracer. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { presets, run, slots, MemoryTracer } = require('./support');

test('tracer: call frames push and pop; returned objects survive', () => {
  const t = run(presets.byId('frames').code);
  const kinds = t.steps.map((s) => s.kind);
  assert.deepEqual(kinds, ['start', 'call', 'stmt', 'stmt', 'return', 'stmt']);
  assert.equal(t.steps[1].frames.length, 2);
  assert.deepEqual(slots(t.steps[3], 1), { x: '3', y: '4', label: '"P"', point: '#2' });
  assert.deepEqual(t.steps[4].returnValue, { kind: 'ref', ref: 2 });
  assert.equal(t.steps[5].frames.length, 1, 'frame popped after return');
  assert.equal(slots(t.steps[5]).p, '#2');
  assert.equal(t.steps[0].heap[1].kind, 'function', 'hoisted function object');
});

test('tracer: recursion stacks one frame per call', () => {
  const t = run(presets.byId('recursion').code);
  assert.equal(Math.max(...t.steps.map((s) => s.frames.length)), 5);
  assert.equal(slots(t.steps.at(-1)).result, '24');
});

test('tracer: loop bodies are traced per iteration; block-scoped counters are hidden', () => {
  const t = run(presets.byId('loop').code);
  const labels = t.steps.filter((s) => s.line === 4).map((s) => s.heap[1].label);
  assert.deepEqual(labels, ['Array(1)', 'Array(2)', 'Array(3)', 'Array(4)']);
  assert.equal('i' in slots(t.steps[3]), false);
});

test('tracer: runtime errors keep earlier steps and report the line', () => {
  const t = run('let a = { x: 1 };\nlet b = null;\nlet c = b.x;');
  assert.equal(t.ok, false);
  assert.equal(t.error.name, 'TypeError');
  assert.equal(t.error.line, 3);
  assert.equal(t.steps.at(-1).kind, 'error');
  assert.equal(t.steps.length, 4);
});

test('tracer: syntax errors are reported with a line and no steps', () => {
  const t = run('let a = 1;\nlet b = ;\nlet c = 3;');
  assert.equal(t.error.phase, 'compile');
  assert.equal(t.error.name, 'SyntaxError');
  assert.equal(t.error.line, 2);
  assert.equal(t.steps.length, 0);
});

test('tracer: runaway loops stop at the step limit; strict mode rejects implicit globals', () => {
  const t = new MemoryTracer({ maxSteps: 50 }).run('let n = 0;\nwhile (true) {\n  n++;\n}');
  assert.equal(t.truncated, true);
  assert.equal(t.steps.length, 50);
  assert.equal(run('leak = 5;').error.name, 'ReferenceError');
});

test('tracer: console output is captured with the step it belongs to', () => {
  const t = run('let a = { k: [1] };\nconsole.log("a is", a);\nlet b = 2;');
  assert.deepEqual(t.console.map((l) => [l.text, l.step]), [['a is {"k":[1]}', 2]]);
});

test('tracer: maps, sets, dates, functions and classes are described', () => {
  const last = run('let m = new Map([["k", 1]]);\nlet s = new Set([1, 2]);\nclass Pt {}\nlet p = new Pt();\nconst f = () => 1;').steps.at(-1);
  const labels = last.order.map((id) => last.heap[id].label);
  assert.deepEqual(labels, ['Map(1)', 'Set(2)', 'class Pt', 'Pt', 'ƒ f']);
  assert.equal(MemoryTracer.primDisplay('x'.repeat(40), 10).display, JSON.stringify('x'.repeat(9) + '…'));
  assert.equal(MemoryTracer.primDisplay(-0).display, '-0');
  assert.equal(MemoryTracer.formatValue((() => { const o = {}; o.o = o; return o; })()), '{"o":"[Circular]"}');
});
