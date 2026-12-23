/** Unit tests: kinetic-xox, burst. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JB, tracks } = require('./support');

const Burst = JB.require('pg.kineticXox.Burst');
const Sequencer = JB.require('pg.kineticXox.Sequencer');

/* ---------------------------------------------------------------- particles */
test('Burst: spawns, falls under gravity, fades and dies; capped', () => {
  const b = new Burst({ rng: JB.math.rng(3), max: 50 });
  b.spawn(100, 100, { count: 30, speed: 300, gravity: 1000, ttl: 1 });
  assert.equal(b.alive, 30);
  const y0 = b.items.reduce((s, p) => s + p.y, 0);
  for (let i = 0; i < 30; i++) b.step(1 / 60);
  const y1 = b.items.reduce((s, p) => s + p.y, 0);
  assert.ok(y1 / b.alive > y0 / 30, 'net downward drift');
  b.items.forEach((p) => { const a = Burst.alpha(p); assert.ok(a >= 0 && a <= 1); });
  for (let i = 0; i < 120; i++) b.step(1 / 60);
  assert.equal(b.alive, 0);
  b.spawn(0, 0, { count: 80 });
  assert.equal(b.alive, 50);
});

/* ---------------------------------------------------------------- sequencer */
test('Sequencer: phrase timing, tempo as a speed multiplier, wrap-around, drones', () => {
  const s = new Sequencer(tracks);
  const p = s.next(10);
  const ph0 = tracks[0].phrases[0];
  assert.equal(p.notes.length, ph0.notes.length);
  assert.equal(p.notes[0].time, 10);
  assert.ok(Math.abs(p.notes[1].time - (10 + ph0.speed)) < 1e-9);
  assert.equal(p.notes[0].swara, 'PA');
  assert.ok(Math.abs(p.end - (10 + ph0.speed * ph0.notes.length)) < 1e-9);
  assert.deepEqual(p.drones.map((d) => d.freq), [ph0.notes[0] / 2, ph0.notes[ph0.notes.length - 1] / 2]);

  s.setTrack(0);
  s.setTempo(2);
  const fast = s.next(0);
  assert.ok(Math.abs(fast.notes[0].dur - ph0.speed / 2) < 1e-9, 'tempo 2 halves the note length');
  assert.equal(s.setTempo(9), 2);
  assert.equal(s.setTempo(0.1), 0.5);

  s.setTrack(1);
  const seen = [];
  for (let i = 0; i < 6; i++) seen.push(s.next(i).phrase);
  assert.deepEqual(seen, [0, 1, 2, 3, 0, 1]);
  assert.equal(s.setTrack(5), 1, 'wraps track index');
  assert.equal(s.setTrack(-1), 3);
  assert.equal(s.current.name, 'Dark Pulse');
  assert.throws(() => new Sequencer([]), TypeError);
});
