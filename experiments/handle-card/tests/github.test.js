/** Unit tests: handle-card, github. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, O, all, layouts, draw, span, PEOPLE } = require('./support');

test('github: missing activity still gives a card, asked again sooner; missing repositories do not', async () => {
  const s = setup(); s.world.events = () => s.reply(500, {});
  assert.equal((await s.client.load('mira')).model.activity, null);
  s.clock.t += 6 * 60e3;
  assert.equal((await s.client.load('mira')).from, 'network');
  const p = setup(); p.world.repos = () => p.reply(500, {});
  await assert.rejects(p.client.load('mira'), { kind: 'server' });
});

test('github: storage keeps only the newest cards', async () => {
  const s = setup();
  for (let i = 0; i < O.cache.max + 5; i++) { s.clock.t += 1000; await s.client.load('user' + i); }
  assert.equal(s.client.read('user0'), null);
  assert.ok(s.client.read('user' + (O.cache.max + 4)));
  assert.equal(Object.keys(s.client.store.get('cards')).length, O.cache.max);
});

test('scene: nothing leaves the card or overlaps on its line, for any profile, shape and mix of sections', () => {
  for (const [who, m] of Object.entries(PEOPLE)) for (const l of layouts) for (let mask = 0; mask < 32; mask++) {
    const show = all.filter((_, i) => mask & (1 << i));
    const at = who + '/' + l.id + '/' + show;
    const texts = draw(m, l, show).nodes.filter((n) => n.type === 'text');
    texts.forEach((n) => {
      const [a, b] = span(n);
      assert.ok(a >= 30 && b <= l.w - 30, at + ': "' + n.text + '" spans ' + a.toFixed() + ' to ' + b.toFixed());
      assert.ok(n.y - n.size * 0.7 >= 20 && n.y <= l.h - 20 && n.size > 10, at + ': "' + n.text + '" y ' + n.y);
    });
    for (const n of texts) for (const o of texts) {
      if (n === o || n.role || o.role || Math.abs(n.y - o.y) > 4) continue;
      const [a, b] = span(n), [c, d] = span(o);
      assert.ok(b <= c + 1 || d <= a + 1, at + ': "' + n.text + '" meets "' + o.text + '"');
    }
    // no words on the engraving
    const face = draw(m, l, show).nodes.find((n) => n.type === 'avatar'), R = face.r / 0.365;
    texts.forEach((n) => {
      const [a, b] = span(n), dx = Math.max(a - face.x, face.x - b, 0), dy = Math.max(n.y - n.size * 0.7 - face.y, face.y - n.y, 0);
      assert.ok(Math.hypot(dx, dy) >= R, at + ': "' + n.text + '" touches the seal');
    });
  }
});

test('scene: the seal takes the room that hidden sections leave, and stays large', () => {
  const radius = (l, show) => draw(PEOPLE.usual, l, show).nodes.find((n) => n.type === 'avatar').r / 0.365;
  const [wide, portrait] = layouts;
  assert.ok(radius(wide, []) > radius(wide, all) * 1.2);
  assert.ok(radius(portrait, []) > radius(portrait, all) * 1.2);
  assert.ok(radius(wide, all) >= 190 && radius(portrait, all) >= 190);
});
