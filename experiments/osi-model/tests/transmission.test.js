/** Unit tests: osi-model, transmission. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { mk } = require('./support');

test('Transmission: play runs through every step to done', () => {
  const tx = mk();
  const seen = [];
  const states = [];
  tx.on('step', (e) => seen.push(e.step.id));
  tx.on('state', (e) => states.push(e.state));
  let done = 0;
  tx.on('done', () => done++);
  assert.equal(tx.state, 'idle');
  assert.ok(tx.play());
  for (let i = 0; i < 2000 && tx.state !== 'done'; i++) tx.tick(50);
  assert.equal(tx.state, 'done');
  assert.equal(done, 1);
  assert.equal(seen.length, tx.steps.length);
  assert.deepEqual(states, ['playing', 'done']);
  assert.equal(tx.progress, 1);
});

test('Transmission: tick carries leftover time across step boundaries', () => {
  const tx = mk();
  tx.play();
  tx.tick(tx.steps[0].duration + tx.steps[1].duration + 10);
  assert.equal(tx.index, 2);
  assert.equal(tx.elapsed, 10);
});

test('Transmission: pause freezes time; speed scales it', () => {
  const tx = mk();
  tx.play();
  tx.tick(100);
  tx.pause();
  const e = tx.elapsed;
  tx.tick(1000);
  assert.equal(tx.elapsed, e);
  tx.setSpeed(2);
  tx.play();
  tx.tick(100);
  assert.equal(tx.elapsed, e + 200);
  assert.throws(() => tx.setSpeed(0), RangeError);
  assert.throws(() => tx.setSpeed(NaN), RangeError);
});

test('Transmission: next() plays exactly one step then pauses; prev() settles instantly', () => {
  const tx = mk();
  const events = [];
  tx.on('step', (e) => events.push([e.index, e.direction, e.instant]));
  tx.next();
  assert.equal(tx.state, 'stepping');
  tx.tick(99999);
  assert.equal(tx.index, 0);
  assert.equal(tx.state, 'paused');
  assert.equal(tx.t, 1);
  tx.next();
  tx.tick(99999);
  assert.equal(tx.index, 1);
  tx.prev();
  assert.equal(tx.index, 0);
  assert.equal(tx.t, 1);
  assert.deepEqual(events, [[0, 1, false], [1, 1, false], [0, -1, true]]);
  tx.prev();
  assert.equal(tx.state, 'idle');
  assert.equal(tx.index, -1);
  assert.equal(tx.prev(), false);
});

test('Transmission: seek jumps, clamps, and finishing via seek marks done', () => {
  const tx = mk();
  tx.seek(5);
  assert.equal(tx.index, 5);
  assert.equal(tx.state, 'paused');
  tx.seek(999);
  assert.equal(tx.index, tx.last);
  assert.equal(tx.state, 'done');
  assert.equal(tx.next(), false);
  tx.play(); // replay from the start after done
  assert.equal(tx.index, 0);
  assert.equal(tx.state, 'playing');
  tx.seek(-5);
  assert.equal(tx.state, 'idle');
});
