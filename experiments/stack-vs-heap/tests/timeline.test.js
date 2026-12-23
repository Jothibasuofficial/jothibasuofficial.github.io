/** Unit tests: stack-vs-heap, timeline. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { presets, timeline, Timeline } = require('./support');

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
