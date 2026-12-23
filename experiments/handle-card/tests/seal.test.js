/** Unit tests: handle-card, seal and its patterns. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { O, seal } = require('./support');
const ids = O.patterns.map((p) => p.id);
const paths = (marks) => marks.map((m) => m.d).join('');

test('seal: one name always gives the same engraving, other names a different one, in every pattern', () => {
  const names = Array.from({ length: 60 }, (_, i) => 'user' + i);
  for (const id of ids) {
    assert.deepEqual(seal.engrave('Mira', id, 86, 164), seal.engrave('mira', id, 86, 164), id);
    assert.equal(new Set(names.map((n) => paths(seal.engrave(n, id, 86, 164)))).size, names.length, id);
  }
  assert.equal(new Set(ids.map((id) => paths(seal.engrave('mira', id, 86, 164)))).size, 8);
});

test('seal: every line stays between the portrait and the bezel, on the card and in the preview', () => {
  for (const id of ids) for (const name of ['mira', 'a', 'w'.repeat(39), 'jothibasuofficial', 'x-1', 'octo_corp', 'torvalds']) {
    for (const [marks, from, to] of [[seal.engrave(name, id, 86, 164), 80, 169], [seal.engrave(name, id, 86, 194), 80, 199], [seal.preview(name, id), 50, 197]]) {
      paths(marks).match(/-?[\d.]+ -?[\d.]+/g).forEach((p) => { const r = Math.hypot(...p.split(' ').map(Number)); assert.ok(r > from && r < to, id + ' ' + name + ' ' + r); });
      assert.doesNotMatch(paths(marks), /NaN|undefined|Infinity/);
      assert.ok(marks.every((m) => m.d && m.w > 0 && m.o > 0 && m.o <= 1), id + ' ' + name);
    }
  }
});

test('seal: the bezel marks busy steps longer, with the newest at the top', () => {
  const steps = new Array(30).fill(0); steps[29] = 9; steps[14] = 1;
  const marks = seal.bezel(steps, 100, 120);
  const reach = (i) => Math.hypot(...marks[i * 3 + 1].d.split('L')[1].split(' ').map(Number));
  assert.equal(marks.length, 90);
  assert.ok(reach(29) > reach(14) && reach(14) > reach(3));
  const [x, y] = marks[29 * 3 + 1].d.slice(1).split('L')[0].split(' ').map(Number);
  assert.ok(Math.abs(x) < 0.2 && y < -99);
});
