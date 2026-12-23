/** Unit tests: stack-vs-heap, arrow routing. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { P } = require('./support');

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
