/** Unit tests: kinetic-xox, springgrid. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { config, SpringGrid } = require('./support');

test('SpringGrid: the pointer pushes nearby points away and leaves distant ones alone', () => {
  const g = new SpringGrid(config.physics);
  g.setPointer(1.2, 1.0);
  for (let i = 0; i < 30; i++) g.step(1 / 60);
  const near = g.point(1, 1);   // rest (1,1): pointer is to its right, so it moves left
  assert.ok(near.x < 1 - 0.02, 'pushed away from the pointer, got ' + near.x);
  const far = g.point(3, 3);
  assert.equal(far.x, 3);
  assert.equal(far.y, 3);
});

test('SpringGrid: settles back to rest after the pointer leaves (energy decays)', () => {
  const g = new SpringGrid(config.physics);
  g.setPointer(1.5, 1.5);
  for (let i = 0; i < 60; i++) g.step(1 / 60);
  g.impulse(1.5, 1.5, 3);
  g.clearPointer();
  const e0 = g.energy();
  assert.ok(e0 > 0);
  let prev = e0, rises = 0;
  for (let i = 0; i < 6 * 60; i++) { g.step(1 / 60); const e = g.energy(); if (e > prev * 1.0001) rises++; prev = e; }
  assert.equal(rises, 0, 'energy never increases without a driving force');
  assert.ok(g.maxDisplacement() < 1e-3, 'settled, max displacement ' + g.maxDisplacement());
});

test('SpringGrid: fixed sub-steps make the result frame-rate independent', () => {
  const run = (fps) => {
    const g = new SpringGrid(config.physics);
    g.setPointer(0.8, 1.1);
    for (let i = 0; i < fps; i++) g.step(1 / fps);
    return g.point(1, 1);
  };
  const a = run(60), b = run(120), c = run(240);
  assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(b.x - c.x) < 1e-6, [a.x, b.x, c.x].join(' '));
  const g = new SpringGrid({ hz: 120 });
  assert.equal(g.step(1 / 60), 2);
  assert.equal(g.step(10), 12, 'clamped after a stall');
});

test('SpringGrid: the calm (reduced-motion) profile deforms less and settles faster', () => {
  const settleTime = (patch) => {
    const g = new SpringGrid(Object.assign({}, config.physics, patch));
    g.setPointer(1.4, 1.4);
    for (let i = 0; i < 60; i++) g.step(1 / 60);
    const peak = g.maxDisplacement();
    g.clearPointer();
    let t = 0;
    while (g.maxDisplacement() > 1e-3 && t < 20) { g.step(1 / 60); t += 1 / 60; }
    return { peak, t };
  };
  const lively = settleTime({});
  const calm = settleTime(config.physicsCalm);
  assert.ok(calm.peak < lively.peak, 'calm peak ' + calm.peak + ' vs ' + lively.peak);
  assert.ok(calm.t < lively.t, 'calm settles in ' + calm.t + 's vs ' + lively.t + 's');
});
