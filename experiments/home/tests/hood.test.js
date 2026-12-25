const test = require('node:test');
const assert = require('node:assert/strict');
const HoodSim = require('../../tests/helpers/jb').load('home').home.HoodSim;

test('a tick goes from the data through the engine to the screen', () => {
  const sim = new HoodSim(), seen = [];
  for (let i = 0; i < 10; i++) { if (seen[seen.length - 1] !== sim.layer) seen.push(sim.layer); sim.step(0.099); }
  assert.deepEqual(seen, [2, 1, 0]);
});

test('a finished tick is on the screen and the next value is up', () => {
  const sim = new HoodSim(), first = sim.value;
  sim.step(1.01);
  assert.equal(sim.shown[sim.shown.length - 1], first);
  assert.equal(sim.shown.length, HoodSim.KEEP);
  assert.equal(sim.value, HoodSim.DATA[1]);
});

test('the tick only ever rises, and the gears turn only while the engine works', () => {
  const sim = new HoodSim(); let h = 0;
  for (let i = 0; i < 9; i++) { const was = sim.turn; sim.step(0.1); if (sim.phase < 0.95) assert.ok(sim.height >= h); h = sim.height; if (sim.layer !== 1) assert.equal(sim.turn, was); }
  assert.ok(sim.turn > 0);
});
