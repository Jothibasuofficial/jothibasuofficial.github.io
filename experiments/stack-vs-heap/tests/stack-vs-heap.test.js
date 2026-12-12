/**
 * Unit tests for Stack vs Heap Arena: data/ + core/ (and the pure arrow router).
 *   node --test stack-vs-heap/tests/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
['data/config', 'data/presets', 'core/lexer', 'core/instrumenter', 'core/tracer', 'core/timeline', 'core/narrator', 'core/layout', 'ui/arrow-layer']
  .forEach((f) => require('../js/' + f + '.js'));

const P = JB.pg.stackVsHeap;
const { lexer, instrumenter, MemoryTracer, Timeline, narrator, layout, presets, config } = P;

const run = (src) => new MemoryTracer().run(src);
const slots = (step, frame) => Object.fromEntries(step.frames[frame || 0].slots.map((s) => [s.name, s.value.kind === 'ref' ? '#' + s.value.ref : s.value.display]));
const timeline = (src, opts) => new Timeline(opts).load(run(src));

/* ---------------------------------------------------------------- data */
test('presets: 13 unique examples, each with code, title, icon and lesson', () => {
  assert.equal(presets.list.length, 13);
  assert.equal(new Set(presets.list.map((p) => p.id)).size, 13);
  presets.list.forEach((p) => { assert.ok(p.title && p.icon.startsWith('fa-') && p.code.length > 10 && p.lesson.length > 40, p.id); });
  assert.equal(presets.byId('nope'), null);
  assert.ok(presets.byId(presets.defaultId));
});

test('presets: the nine original examples keep their ids', () => {
  assert.deepEqual(presets.list.slice(0, 9).map((p) => p.id), ['primitives', 'references', 'sharing', 'equality', 'arrays', 'gc', 'circular', 'deepNested', 'memoryLeak']);
});

test('every preset traces without errors, deep mode, within limits', () => {
  presets.list.forEach((p) => {
    const t = run(p.code);
    assert.equal(t.ok, true, p.id + ': ' + JSON.stringify(t.error));
    assert.equal(t.mode, 'deep', p.id);
    assert.ok(t.steps.length >= 3 && t.steps.length < config.limits.maxSteps, p.id);
    assert.equal(t.steps[0].kind, 'start');
  });
});

/* ---------------------------------------------------------------- lexer */
test('lexer: strings, templates, comments and regex never leak brackets', () => {
  const toks = lexer.tokenize('let s = "a { ("; // ) }\nlet t = `x ${ {a:1}.a } ]`; let r = /[}]/g;');
  const punct = toks.filter((t) => t.type === 'punct').map((t) => t.value).join('');
  assert.equal(punct, '=;=;=;');
  assert.deepEqual(toks.filter((t) => t.type === 'comment').map((t) => t.value), ['// ) }']);
  assert.equal(toks.find((t) => t.type === 'regex').value, '/[}]/g');
  assert.equal(toks.find((t) => t.type === 'template').line, 2);
});

test('lexer: keywords vs literals vs property names; never throws on junk', () => {
  const toks = lexer.tokenize('const x = obj.let ?? null');
  assert.deepEqual(toks.filter(lexer.isSignificant).map((t) => t.type), ['keyword', 'ident', 'punct', 'ident', 'punct', 'ident', 'punct', 'literal']);
  assert.doesNotThrow(() => lexer.tokenize('"unterminated\n`also /* nope'));
  assert.equal(lexer.tokenize('a / b / c').filter((t) => t.type === 'regex').length, 0);
});

/* ---------------------------------------------------------------- instrumenter */
test('instrumenter: declaration names include destructuring, defaults and rest', () => {
  const names = (src) => instrumenter.declaredNames(lexer.tokenize(src).filter(lexer.isSignificant));
  assert.deepEqual(names('let a = 1, b = f(x, y);'), ['a', 'b']);
  assert.deepEqual(names('const { p, q: r, s = 2, ...rest } = o;'), ['p', 'r', 's', 'rest']);
  assert.deepEqual(names('var [m, , n = 3] = arr'), ['m', 'n']);
});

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

/* ---------------------------------------------------------------- timeline */
test('timeline: cursor navigation emits change and clamps', () => {
  const tl = timeline(presets.byId('primitives').code);
  const seen = [];
  tl.on('change', (e) => seen.push(e.index));
  assert.equal(tl.next(), true); assert.equal(tl.last(), true); assert.equal(tl.next(), false);
  assert.equal(tl.atEnd, true); tl.first(); assert.equal(tl.atStart, true); tl.go(99);
  assert.deepEqual(seen, [1, 3, 0, 3]);
});

test('timeline: auto GC shows garbage for one step, then reclaims it', () => {
  const src = 'let a = { v: 1 };\na = null;\nlet b = 2;\nlet c = 3;';
  const tl = timeline(src);
  assert.equal(tl.view(2).garbage.length, 1);
  assert.equal(tl.view(2).garbage[0].state, 'garbage');
  assert.equal(tl.view(3).garbage.length, 0);
  assert.equal(tl.view(3).nodes.length, 0);
});

test('timeline: manual GC keeps garbage until sweep(); scrubbing back is time travel', () => {
  const tl = timeline('let a = { v: 1 };\na = null;\nlet b = 2;\nlet c = 3;', { autoGC: false });
  assert.equal(tl.view(4).garbage.length, 1);
  tl.go(3);
  const swept = tl.sweep();
  assert.deepEqual(swept.map((n) => n.id), [1]);
  assert.equal(tl.view(3).garbage.length, 0);
  assert.equal(tl.view(4).garbage.length, 0);
  assert.equal(tl.view(2).garbage.length, 1, 'before the sweep it is still there');
  assert.deepEqual(tl.sweep(), [], 'nothing left to sweep');
  assert.equal(tl.setAutoGC(true), true);
  assert.equal(tl.setAutoGC(true), false);
});

test('timeline: cycles become garbage together; retained children stay live', () => {
  const c = timeline(presets.byId('circular').code, { autoGC: false });
  const v = c.view(c.size - 1);
  assert.deepEqual(v.garbage.map((n) => n.id), [1, 2]);
  assert.deepEqual(v.links.filter((l) => l.kind === 'dead').length, 2);
  const leak = timeline(presets.byId('memoryLeak').code);
  const lv = leak.view(leak.size - 1);
  assert.deepEqual(lv.live.map((n) => n.id), [2]);
  assert.deepEqual(lv.garbage.map((n) => n.id), [1]);
  assert.ok(lv.links.some((l) => l.kind === 'dead' && l.to === 2), 'garbage parent still points at the live child');
});

test('timeline: stats, links and referrers', () => {
  const tl = timeline(presets.byId('sharing').code);
  const v = tl.view(tl.size - 1);
  assert.deepEqual(v.stats, { frames: 1, slots: 2, stackBytes: 32, heapBytes: 64, garbageBytes: 0, liveCount: 2, garbageCount: 0 });
  assert.deepEqual(v.links.map((l) => l.key).sort(), ['h:2:person', 's:1:job', 's:1:person']);
  assert.deepEqual(Timeline.referrers(v, 1), ['person', '#2.person']);
  assert.equal(tl.peakHeap(), 64);
});

/* ---------------------------------------------------------------- narrator */
const story = (src, opts) => { const tl = timeline(src, opts); return Array.from({ length: tl.size }, (_, i) => narrator.describe(i ? tl.view(i - 1) : null, tl.view(i))); };
const types = (n) => n.events.map((e) => e.type);

test('narrator: explains value copies, reference copies, mutation and comparisons', () => {
  const p = story(presets.byId('primitives').code);
  assert.match(p[0].headline, /global frame/);
  assert.match(p[2].events[0].text, /`b = a` copies the value 5/);
  assert.deepEqual(types(p[3]), ['assign']);
  const r = story(presets.byId('references').code);
  assert.deepEqual(types(r[1]), ['alloc']);
  assert.deepEqual(types(r[2]), ['copy-ref']);
  assert.match(r[3].events[0].text, /mutated in place.*`x`, `y`/);
  const e = story(presets.byId('equality').code);
  assert.ok(e[4].events.some((x) => x.type === 'compare' && /→ false/.test(x.text)));
});

test('narrator: frames, returns, unreachable objects and reclamation', () => {
  const f = story(presets.byId('frames').code);
  assert.deepEqual(types(f[1]), ['copy-value', 'copy-value']);
  assert.match(f[4].headline, /returns a reference to #2/);
  assert.ok(types(f[5]).includes('pop'));
  const g = story('let a = { v: 1 };\na = null;\nlet b = 2;');
  assert.ok(types(g[2]).includes('unreachable'));
  assert.equal(g[2].tone, 'warn');
  assert.ok(types(g[3]).includes('collect'));
  const sw = narrator.sweep([{ id: 1, size: 24 }]);
  assert.match(sw.events[1].text, /#1 \(≈ 24 B\)/);
});

test('narrator: errors and no-op statements', () => {
  const err = story('let a = null;\na.b = 1;');
  assert.equal(err.at(-1).tone, 'error');
  assert.match(err.at(-1).headline, /^TypeError/);
  const noop = story('let a = 1;\na + 1;');
  assert.deepEqual(types(noop.at(-1)), ['info']);
});

/* ---------------------------------------------------------------- layout + routing */
test('layout: one column per depth when wide, masonry when narrow, stable order', () => {
  const nodes = [{ id: 3, depth: 2 }, { id: 1, depth: 1 }, { id: 2, depth: 1 }];
  const wide = layout.layout(nodes, { width: 800, heights: { 1: 100, 2: 80, 3: 60 } });
  assert.equal(wide.mode, 'depth');
  assert.equal(wide.pos[1].x, wide.pos[2].x);
  assert.ok(wide.pos[3].x > wide.pos[1].x);
  assert.equal(wide.pos[2].y, wide.pos[1].y + 100 + config.layout.gapY);
  const narrow = layout.layout(nodes, { width: 200, heights: {} });
  assert.equal(narrow.mode, 'masonry');
  assert.equal(narrow.columns, 1);
  assert.deepEqual([narrow.pos[1].y < narrow.pos[2].y, narrow.pos[2].y < narrow.pos[3].y], [true, true]);
  const forced = layout.layout(nodes, { width: 800, mode: 'masonry' });
  assert.equal(forced.mode, 'masonry');
  assert.deepEqual(layout.clampPos({ x: -20, y: 5 }, { width: 100, height: 50 }, { width: 300, height: 200 }), { x: 0, y: 5 });
});

test('arrow routing: right, left, below and self-references', () => {
  const box = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h, width: w, height: h });
  const right = P.ArrowLayer.route({ x: 10, y: 50 }, box(200, 30, 100, 80));
  assert.match(right.d, /^M10 50 C/);
  assert.deepEqual(right.end, [200, 47]);
  const left = P.ArrowLayer.route({ x: 400, y: 50 }, box(10, 30, 100, 80), box(300, 20, 100, 80));
  assert.deepEqual(left.end, [110, 47]);
  const below = P.ArrowLayer.route({ x: 150, y: 20 }, box(10, 200, 160, 80));
  assert.equal(below.end[1], 200);
  const self = P.ArrowLayer.route({ x: 110, y: 60 }, box(10, 30, 100, 80), box(10, 30, 100, 80));
  assert.deepEqual(self.end, [110, 42]);
  assert.match(self.head, /^M110 42 L/);
});
