/** Unit tests: osi-model, transmission details. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { Transmission, mk, dwdm } = require('./support');

test('Transmission: toggle and reset', () => {
  const tx = mk();
  let resets = 0;
  tx.on('reset', () => resets++);
  tx.toggle();
  assert.equal(tx.state, 'playing');
  tx.toggle();
  assert.equal(tx.state, 'paused');
  tx.toggle();
  assert.equal(tx.state, 'playing');
  tx.reset();
  assert.equal(tx.state, 'idle');
  assert.equal(resets, 1);
  assert.equal(tx.progress, 0);
  const empty = new Transmission([]);
  assert.equal(empty.play(), false);
  assert.equal(empty.next(), false);
});

/* ---------------------------------------------------------------- DWDM */
test('dwdm.plan: seeded, 8 bursts over 4 channels, 6-10 pulses per train', () => {
  const a = dwdm.plan({ seed: 160 });
  assert.deepEqual(a, dwdm.plan({ seed: 160 }));
  assert.notDeepEqual(a, dwdm.plan({ seed: 161 }));
  assert.ok(a.length >= 48 && a.length <= 80);
  assert.deepEqual([...new Set(a.map((p) => p.channel))].sort(), [0, 1, 2, 3]);
  assert.ok(a.every((p) => p.lane >= 0 && p.lane < 1 && p.duration >= 380 && p.duration <= 430));
  assert.ok(a.some((p) => p.jumbo) && a.some((p) => !p.jumbo));
  assert.equal(dwdm.span(a), Math.max(...a.map((p) => p.delay + p.duration)));
});
