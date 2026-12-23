/** Unit tests: handle-card, scene. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { O, all, layouts, draw, span, PEOPLE, scene } = require('./support');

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

test('scene: every pattern is painted as strokes in the foil of the finish', () => {
  for (const p of O.patterns) {
    const lines = draw(PEOPLE.usual, layouts[0], all, O.themes[0], p.id).nodes.filter((n) => n.role === 'weave');
    assert.ok(lines.length && lines.every((n) => n.stroke.stops.length === 4 && n.width > 0), p.id);
  }
});

test('scene: placeholder shows the handle but no invented facts', () => {
  layouts.forEach((l) => assert.deepEqual(draw(scene.placeholder('mira'), l).nodes.filter((n) => n.type === 'text').map((n) => n.text), ['mira']));
});
