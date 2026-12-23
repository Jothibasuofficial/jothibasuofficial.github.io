/** Unit tests: stack-vs-heap, narrator. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { narrator, timeline, presets, layout, config } = require('./support');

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
