/** Unit tests: mern-lifecycle-map, timeline. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { TL, SC, worldAt } = require('./support');

/* ------------------------------------------------------------------ timeline */
test('timeline: cumulative segments, index and boundaries', () => {
  const tl = TL.build([{ duration: 100 }, { duration: 200 }, { duration: 50 }]);
  assert.deepEqual(tl.map((s) => [s.start, s.end]), [[0, 100], [100, 300], [300, 350]]);
  assert.equal(TL.total(tl), 350);
  assert.equal(TL.indexAt(tl, 0), -1);
  assert.equal(TL.indexAt(tl, 1), 0);
  assert.equal(TL.indexAt(tl, 100), 0, 'a boundary belongs to the step that just finished');
  assert.equal(TL.indexAt(tl, 100.5), 1);
  assert.equal(TL.indexAt(tl, 999), 2);
  assert.equal(TL.progressAt(tl, 1, 200), 0.5);
  assert.equal(TL.nextBoundary(tl, 0), 100);
  assert.equal(TL.nextBoundary(tl, 100), 300);
  assert.equal(TL.nextBoundary(tl, 150), 300);
  assert.equal(TL.prevBoundary(tl, 300), 100);
  assert.equal(TL.prevBoundary(tl, 150), 100);
  assert.equal(TL.prevBoundary(tl, 100), 0);
  assert.equal(TL.total([]), 0);
});

/* ------------------------------------------------------------------ world */
test('world: standby before anything happens', () => {
  const sc = SC.byId('register');
  const w = worldAt(sc, null, 0);
  assert.equal(w.index, -1);
  assert.equal(w.ui, 'idle');
  assert.deepEqual(w.fields, { email: '', password: '' });
  assert.deepEqual(w.logs, []);
  assert.equal(w.packet, null);
  assert.equal(w.db.docs, 2);
});

test('world: typing reveals text progressively with a caret, password masked in payload', () => {
  const sc = SC.byId('register');
  const tl = TL.build(sc.steps);
  const half = worldAt(sc, tl, tl[0].duration / 2);
  assert.equal(half.caret, 'email');
  assert.ok(half.fields.email.length > 3 && half.fields.email.length < 15);
  assert.ok('jothibasu@example.com'.startsWith(half.fields.email));
  const pw = worldAt(sc, tl, tl[1].end);
  assert.equal(pw.fields.password, 's3cure-pass!');
  assert.equal(pw.caret, null);
  assert.equal(pw.payload.json.password, '••••••••••••', 'secrets are masked in the inspector');
  assert.equal(pw.payload.json.email, 'jothibasu@example.com');
});

test('world: transit carries a packet between linked tiers', () => {
  const sc = SC.byId('register');
  const tl = TL.build(sc.steps);
  const i = sc.steps.findIndex((s) => s.id === 'req-net');
  const w = worldAt(sc, tl, tl[i].start + tl[i].duration * 0.5);
  assert.deepEqual({ ...w.packet, p: Math.round(w.packet.p * 10) / 10 }, { from: 'browser', to: 'network', dir: 'request', label: 'POST', p: 0.5 });
  assert.equal(w.active, 'network');
  assert.equal(w.sending, 'browser');
  assert.equal(w.ui, 'loading', 'button stays busy while the request is in flight');
});
