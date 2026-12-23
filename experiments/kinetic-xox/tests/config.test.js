/** Unit tests: kinetic-xox, config. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JB, config, tracks, sfx, R, board } = require('./support');

/* ---------------------------------------------------------------- data */
test('config: namespaced modules, modes, levels and physics are well-formed', () => {
  assert.equal(JB.pg.kineticXox.config, config);
  assert.deepEqual(config.modes.map((m) => m.id), ['pvp', 'ai']);
  assert.deepEqual(config.levels.map((l) => l.id), ['casual', 'sharp', 'unbeatable']);
  config.levels.forEach((l) => assert.ok(l.blunder >= 0 && l.blunder < 1));
  assert.equal(config.levels.find((l) => l.id === 'unbeatable').blunder, 0);
  ['stiffness', 'damping', 'radius', 'force', 'hz'].forEach((k) => assert.ok(config.physics[k] > 0, k));
  assert.ok(config.physicsCalm.force < config.physics.force && config.physicsCalm.damping > config.physics.damping);
});

test('tracks: the four original themes, every note has a swara and a finite frequency', () => {
  assert.deepEqual(tracks.map((t) => t.name), ['Raga of Revenge', 'Hero Whistle', 'Arena Anthem', 'Dark Pulse']);
  assert.deepEqual(tracks.map((t) => t.voice.type), ['sine', 'sine', 'sawtooth', 'triangle']);
  tracks.forEach((t) => {
    assert.equal(t.phrases.length, 4);
    t.phrases.forEach((p) => {
      assert.equal(p.swaras.length, p.notes.length);
      p.notes.forEach((f) => assert.ok(Number.isFinite(f) && f > 50 && f < 2000));
      assert.ok(p.speed > 0.1 && p.speed < 0.5);
    });
  });
  assert.equal(sfx.impact.from, 146.83);
  assert.equal(sfx.hover.base, 700);
});

/* ---------------------------------------------------------------- rules */
test('rules: every one of the 8 win lines is detected for both marks', () => {
  assert.equal(R.LINES.length, 8);
  for (const mark of R.MARKS) {
    for (const line of R.LINES) {
      const b = R.empty();
      line.forEach((i) => { b[i] = mark; });
      const r = R.evaluate(b);
      assert.equal(r.winner, mark);
      assert.deepEqual([...r.line], [...line]);
    }
  }
});

test('rules: no false positives, draws detected, mixed lines ignored', () => {
  assert.deepEqual(R.evaluate(R.empty()), { winner: null, line: null });
  assert.equal(R.evaluate(board('XXO......')).winner, null);
  assert.equal(R.evaluate(board('XOXXOOOXX')).winner, 'draw');
  assert.equal(R.evaluate(board('XOX.O..X.')).winner, null);
  assert.equal(R.evaluate(board('XOXOXOOXO')).winner, 'draw');
  // full board with a line is a win, not a draw
  assert.equal(R.evaluate(board('XXXOOXOXO')).winner, 'X');
});
