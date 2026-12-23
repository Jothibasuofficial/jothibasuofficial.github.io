/** Unit tests: handle-card, scene. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { O, all, layouts, draw, span, PEOPLE, seal, scene } = require('./support');

test('scene: words meet WCAG AA against the lit surface exactly where they stand, in every finish', () => {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(hex.length > 7 ? parseInt(hex.slice(7), 16) / 255 : 1);
  const blend = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
  const lum = (c) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  function surface(s, x, y) {
    const t = Math.min(1, Math.max(0, (x * s.w + y * s.h) / (s.w ** 2 + s.h ** 2))) * (s.base.length - 1), i = Math.min(Math.floor(t), s.base.length - 2);
    let c = blend(rgb(s.base[i]), rgb(s.base[i + 1]), t - i).slice(0, 3);
    s.lights.forEach((l) => {
      const d = Math.min(1, Math.hypot(x - l.x, y - l.y) / l.r), p = d < 0.5 ? blend(rgb(l.inner), rgb(l.mid), d * 2) : blend(rgb(l.mid), rgb(l.outer), d * 2 - 1);
      c = blend(c, p.slice(0, 3), p[3]);
    });
    return c;
  }
  for (const t of O.themes) for (const l of layouts) {
    const s = draw(PEOPLE.long, l, all, t);
    s.nodes.filter((n) => n.type === 'text').forEach((n) => {
      const [a, b] = span(n), inks = typeof n.fill === 'string' ? [n.fill] : n.fill.stops.map((x) => x[1]);
      for (const x of [a, (a + b) / 2, b]) for (const ink of inks) {
        const c = contrast(rgb(ink).slice(0, 3), surface(s, x, n.y - n.size * 0.35));
        assert.ok(c >= 4.5, t.id + '/' + l.id + ': "' + n.text.slice(0, 24) + '" has contrast ' + c.toFixed(2));
      }
    });
  }
});

/* ---------------------------------------------------------------- seal */
test('seal: one name always gives the same engraving, other names a different one', () => {
  assert.deepEqual(seal.weave('Mira', 80, 160), seal.weave('mira', 80, 160));
  const names = Array.from({ length: 300 }, (_, i) => 'user' + i);
  assert.equal(new Set(names.map((n) => seal.weave(n, 80, 160)[20])).size, names.length);
});

test('seal: every line stays between the portrait and the bezel', () => {
  for (const name of ['mira', 'a', 'w'.repeat(39), 'jothibasuofficial', 'x-1', 'octo_corp']) {
    seal.weave(name, 84, 160).join('').match(/-?[\d.]+ -?[\d.]+/g).forEach((p) => { const r = Math.hypot(...p.split(' ').map(Number)); assert.ok(r > 80 && r < 164, name + ' ' + r); });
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

test('scene: placeholder shows the handle but no invented facts', () => {
  layouts.forEach((l) => assert.deepEqual(draw(scene.placeholder('mira'), l).nodes.filter((n) => n.type === 'text').map((n) => n.text), ['mira']));
});
