/** Unit tests: mern-lifecycle-map, data. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { LINKS, NODES, SERVER_ROWS, KINDS, SC, ORDER, LAYOUTS, G } = require('./support');

const adjacent = (a, b) => LINKS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/* ------------------------------------------------------------------ data */
test('data: every scenario is well formed', () => {
  assert.deepEqual(SC.map((s) => s.id), ['register', 'profile', 'duplicate']);
  for (const sc of SC) {
    assert.ok(sc.name && sc.short && sc.icon && sc.method && sc.url && sc.summary, sc.id + ' meta');
    const ids = sc.steps.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, sc.id + ' step ids unique');
    assert.ok(sc.steps.length >= 10, sc.id + ' has a full round trip');
    assert.equal(sc.steps[sc.steps.length - 1].kind, 'render', sc.id + ' ends by re-rendering');
    for (const s of sc.steps) {
      const where = sc.id + '/' + s.id;
      assert.ok(KINDS[s.kind], where + ' kind');
      assert.ok(s.duration > 0, where + ' duration');
      assert.ok(s.title && s.insight && s.insight.length > 40, where + ' teaching copy');
      assert.ok(s.log && s.log.text && ['info', 'ok', 'warn', 'err'].includes(s.log.level), where + ' log');
      assert.ok(s.payload && s.payload.label && (s.payload.json || s.payload.live === 'form'), where + ' payload');
      if (s.kind === 'transit') {
        assert.ok(adjacent(s.from, s.to), where + ' hops between linked tiers');
        assert.ok(['request', 'response', 'error'].includes(s.dir), where + ' dir');
        assert.ok(s.label, where + ' packet label');
      } else assert.ok(NODES[s.node], where + ' node');
      if (s.kind === 'type') assert.ok(sc.screen.fields.some((f) => f.id === s.field), where + ' field exists');
      if (s.kind === 'handle') assert.ok(SERVER_ROWS.some((r) => r.id === s.stage), where + ' server row');
      if (s.code) {
        assert.ok(s.code[0] >= 1 && s.code[1] >= s.code[0] && s.code[1] <= sc.code.length, where + ' code range in bounds');
        assert.ok(sc.code[s.code[0] - 1].trim(), where + ' highlights code, not a blank line');
      }
    }
    // the packet must physically make the round trip: browser → … → browser
    const hops = sc.steps.filter((s) => s.kind === 'transit');
    assert.equal(hops[0].from, 'browser');
    assert.equal(hops[hops.length - 1].to, 'browser');
    for (let i = 1; i < hops.length; i++) assert.equal(hops[i].from, hops[i - 1].to, sc.id + ' hops are contiguous');
  }
  assert.equal(SC.byId('profile').id, 'profile');
  assert.equal(SC.byId('nope'), null);
});

test('data: sample emails use example.com and no phone-style numbers appear', () => {
  const text = JSON.stringify(SC);
  assert.ok(!/\+?\d[\d\s-]{8,}\d/.test(text.replace(/\b1[67]\d{8}\b/g, '')), 'no phone-like digit runs (Unix timestamps are exempt)');
  for (const m of text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) assert.match(m, /@example\.com$/);
});

test('data: layouts place every node and keep links straight', () => {
  for (const L of Object.values(LAYOUTS)) {
    for (const id of ORDER) {
      const b = L.nodes[id];
      assert.ok(b, L.id + ' has ' + id);
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= L.w && b.y + b.h <= L.h, L.id + '/' + id + ' inside viewBox');
      assert.ok(['above', 'below'].includes(L.labels[id]));
    }
    for (const [a, b] of LINKS) {
      const s = G.route(L.nodes[a], L.nodes[b], 0);
      assert.ok(s.x1 === s.x2 || s.y1 === s.y2, L.id + ' ' + a + '-' + b + ' is axis aligned');
      assert.ok(G.length(s) > 30, L.id + ' ' + a + '-' + b + ' has visible length');
    }
  }
});
