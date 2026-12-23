/** Unit tests: js-visualize, session. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { P } = require('./support');

/* ---------------- session / auto player ---------------- */
test('session: load, navigate, clamp, clear and report errors', () => {
  const s = new P.session.Session();
  const seen = [];
  s.on('step', (e) => seen.push(e.index));
  const res = s.load(P.presets.byId('primitives').code);
  assert.ok(res.ok); assert.equal(s.index, 0); assert.equal(s.canPrev, false);
  s.next(); s.next(); s.prev();
  assert.deepEqual(seen, [0, 1, 2, 1]);
  s.last(); assert.equal(s.atEnd, true); assert.equal(s.next(), false);
  s.go(-5); assert.equal(s.index, 0);
  s.clear(); assert.equal(s.loaded, false);
  const bad = s.load('let x = ;');
  assert.equal(bad.ok, false); assert.equal(bad.error.name, 'SyntaxError');
});

test('auto player: deterministic schedule, speed, end and restart', () => {
  const q = [];
  const s = new P.session.Session();
  s.load(P.presets.byId('primitives').code);
  const p = new P.session.AutoPlayer(s, { base: 1000, schedule: (fn, ms) => { q.push({ fn, ms }); return q.length; }, cancel: () => {} });
  const events = [];
  ['play', 'pause', 'end', 'speed'].forEach((e) => p.on(e, () => events.push(e)));
  p.setSpeed(2);
  assert.equal(p.interval, 500);
  p.play();
  assert.equal(q[0].ms, 500);
  while (p.playing) q.shift().fn();
  assert.equal(s.atEnd, true);
  assert.deepEqual(events, ['speed', 'play', 'pause', 'end']);
  p.play();
  assert.equal(s.index, 0, 'playing at the end restarts from the first step');
  p.toggle();
  assert.equal(p.playing, false);
});
