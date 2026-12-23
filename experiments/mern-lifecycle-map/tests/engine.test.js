/** Unit tests: mern-lifecycle-map, engine. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { SC, Lifecycle } = require('./support');

test('engine: speed scales time; only supported speeds', () => {
  const e = new Lifecycle(SC, { speed: 2 });
  assert.equal(e.speed, 2);
  e.play().advance(100);
  assert.equal(e.t, 200);
  e.setSpeed(0.5).advance(100);
  assert.equal(e.t, 250);
  assert.throws(() => e.setSpeed(3), RangeError);
  e.setSpeed(4); e.cycleSpeed();
  assert.equal(e.speed, 0.5, 'cycle wraps');
  assert.equal(new Lifecycle(SC, { speed: 7 }).speed, 1, 'bad persisted speed falls back');
});

test('engine: pause at each step stops on boundaries', () => {
  const e = new Lifecycle(SC, { autoPause: true });
  const pauses = [];
  e.on('pause', (p) => pauses.push(p.auto));
  e.play().advance(5000);
  assert.equal(e.t, e.tl[0].end);
  assert.equal(e.status, 'paused');
  assert.deepEqual(pauses, [true]);
  e.play().advance(5000);
  assert.equal(e.t, e.tl[1].end);
  e.setAutoPause(false).play().advance(1e9);
  assert.equal(e.status, 'complete');
});

test('engine: step, seek, end, reset and scenario switching', () => {
  const e = new Lifecycle(SC, { scenario: 'profile' });
  assert.equal(e.scenario.id, 'profile');
  e.stepForward();
  assert.equal(e.index, 0);
  assert.equal(e.t, e.tl[0].end);
  e.stepForward().stepForward();
  assert.equal(e.index, 2);
  e.stepBack();
  assert.equal(e.index, 1);
  e.seek(e.tl[3].start + 10);
  assert.equal(e.index, 3);
  e.stepBack();
  assert.equal(e.t, e.tl[2].end, 'back from mid-step lands on its start');
  e.seekStep(5);
  assert.equal(e.index, 5);
  assert.equal(e.world().step.id, 'query');
  e.end();
  assert.equal(e.status, 'complete');
  e.reset();
  assert.equal(e.status, 'idle');
  e.stepBack();
  assert.equal(e.t, 0, 'cannot go before standby');
  e.seek(-50); assert.equal(e.t, 0);
  e.seek(1e9); assert.equal(e.t, e.total);
  assert.equal(e.firstStepAt('database'), 4, 'the hop into the database counts');
  assert.equal(e.firstStepAt('network'), 1);
  let loaded = null;
  e.on('load', (sc) => { loaded = sc.id; });
  e.play().load('duplicate');
  assert.equal(loaded, 'duplicate');
  assert.equal(e.playing, false, 'loading stops playback');
  assert.equal(e.t, 0);
  assert.throws(() => e.load('nope'), RangeError);
  assert.equal(new Lifecycle(SC, { scenario: 'nope' }).scenario.id, 'register', 'unknown persisted scenario falls back');
});

test('engine: settledWorld shows the end of the current step', () => {
  const e = new Lifecycle(SC);
  e.seek(e.tl[0].duration / 3);
  assert.notEqual(e.world().fields.email, 'jothibasu@example.com');
  assert.equal(e.settledWorld().fields.email, 'jothibasu@example.com');
  assert.equal(e.world(), e.world(), 'memoised per time');
});
