/** Unit tests for Kinetic XOX data + core. Run: node --test kinetic-xox/tests/ (from experiments/) */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
const config = require('../js/data/config.js');
const { tracks, sfx } = require('../js/data/tracks.js');
const R = require('../js/core/rules.js');
const ai = require('../js/core/ai.js');
const Game = require('../js/core/game.js');
const SpringGrid = require('../js/core/spring-grid.js');
const Burst = require('../js/core/particles.js');
const Sequencer = require('../js/core/sequencer.js');

const board = (s) => s.split('').map((c) => (c === '.' ? null : c)); // 'XO.......' -> board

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

test('rules: helpers (other, emptyCells, turnOf, moveFocus wraps, describe)', () => {
  assert.equal(R.other('X'), 'O');
  assert.equal(R.other('O'), 'X');
  assert.deepEqual(R.emptyCells(board('X.O.X....')), [1, 3, 5, 6, 7, 8]);
  assert.equal(R.turnOf(board('.........')), 'X');
  assert.equal(R.turnOf(board('X........')), 'O');
  assert.equal(R.turnOf(board('XO.......')), 'X');
  assert.equal(R.moveFocus(4, 'up'), 1);
  assert.equal(R.moveFocus(4, 'right'), 5);
  assert.equal(R.moveFocus(0, 'up'), 6);
  assert.equal(R.moveFocus(0, 'left'), 2);
  assert.equal(R.moveFocus(8, 'down'), 2);
  assert.equal(R.moveFocus(8, 'right'), 6);
  assert.equal(R.describe(5), 'row 2, column 3');
});

/* ---------------------------------------------------------------- game */
test('Game: alternates turns, rejects illegal moves and emits move/end/change', () => {
  const g = new Game();
  const events = [];
  ['move', 'end', 'change'].forEach((t) => g.on(t, (p) => events.push([t, p])));
  assert.equal(g.turn, 'X');
  assert.ok(g.play(0));
  assert.equal(g.turn, 'O');
  assert.equal(g.play(0), false, 'occupied');
  assert.equal(g.play(9), false, 'out of range');
  assert.equal(g.play(-1), false);
  assert.equal(g.play(1.5), false);
  [3, 1, 4, 2].forEach((i) => g.play(i)); // X: 0,1,2  O: 3,4
  assert.ok(g.over);
  assert.equal(g.winner, 'X');
  assert.deepEqual([...g.line], [0, 1, 2]);
  assert.equal(g.turn, 'X', 'turn stays with the winner');
  assert.equal(g.play(5), false, 'no moves after the end');
  assert.equal(events.filter((e) => e[0] === 'move').length, 5);
  const end = events.find((e) => e[0] === 'end')[1];
  assert.equal(end.winner, 'X');
  assert.equal(events[events.length - 1][0], 'change');
});

test('Game: draw, undo and reset', () => {
  const g = new Game();
  [0, 1, 2, 4, 3, 5, 7, 6, 8].forEach((i) => assert.ok(g.play(i)));
  assert.equal(g.winner, 'draw');
  assert.deepEqual(g.undo(), [], 'cannot undo a finished round');
  g.reset();
  assert.equal(g.moves, 0);
  assert.equal(g.turn, 'X');
  g.play(4); g.play(0); g.play(8);
  let undone = null;
  g.on('undo', (e) => { undone = e; });
  const removed = g.undo(2);
  assert.deepEqual(removed.map((m) => m.index), [8, 0]);
  assert.equal(undone.removed.length, 2);
  assert.equal(g.turn, 'O');
  assert.deepEqual(g.board.filter(Boolean), ['X']);
  assert.equal(g.undo(5).length, 1);
  assert.equal(g.turn, 'X');
});

test('Scoreboard: records results, sanitises persisted input', () => {
  const s = new Game.Scoreboard({ X: 2, O: '1', draw: -3, junk: 9 });
  assert.deepEqual(s.toJSON(), { X: 2, O: 1, draw: 0 });
  s.record('X'); s.record('draw'); s.record('nonsense');
  assert.deepEqual(s.toJSON(), { X: 3, O: 1, draw: 1 });
  assert.equal(s.rounds, 5);
  assert.deepEqual(s.reset(), { X: 0, O: 0, draw: 0 });
});

/* ---------------------------------------------------------------- AI */
/** Explore every possible opponent strategy against the AI; return the outcomes seen. */
function exhaust(aiMark, blunder) {
  const outcomes = { X: 0, O: 0, draw: 0 };
  const rng = JB.math.rng(42);
  (function walk(b, turn) {
    const { winner } = R.evaluate(b);
    if (winner) { outcomes[winner]++; return; }
    if (turn === aiMark) {
      const i = ai.chooseMove(b, aiMark, { blunder, rng });
      const n = b.slice(); n[i] = aiMark;
      walk(n, R.other(turn));
    } else {
      R.emptyCells(b).forEach((i) => { const n = b.slice(); n[i] = turn; walk(n, R.other(turn)); });
    }
  })(R.empty(), 'X');
  return outcomes;
}

test('AI (unbeatable) never loses as O against every possible X strategy', () => {
  const o = exhaust('O', 0);
  assert.equal(o.X, 0, 'X must never win');
  assert.ok(o.O > 0 && o.draw > 0);
});

test('AI (unbeatable) never loses as X against every possible O strategy', () => {
  const o = exhaust('X', 0);
  assert.equal(o.O, 0, 'O must never win');
  assert.ok(o.X > 0);
});

test('AI: perfect self-play is always a draw', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const g = new Game();
    const rng = JB.math.rng(seed);
    while (!g.over) g.play(ai.chooseMove(g.board, g.turn, { rng }));
    assert.equal(g.winner, 'draw', 'seed ' + seed);
  }
});

test('AI: takes an immediate win, blocks an immediate loss, prefers the faster win', () => {
  assert.deepEqual(ai.bestMoves(board('OO.XX....'), 'O'), [2]);           // win now
  assert.deepEqual(ai.bestMoves(board('XX..O....'), 'O'), [2]);           // block
  assert.deepEqual(ai.bestMoves(board('XX.OO....'), 'X'), [2]);           // win beats block
  assert.equal(ai.chooseMove(board('XXXOO....'), 'O'), -1, 'no move on a finished board');
  assert.ok(ai.positions > 1000 && ai.positions < 6000, 'transposition table covers the game tree');
});

test('AI: blunder levels are beatable but deterministic for a seed', () => {
  const a = ai.chooseMove(R.empty(), 'X', { blunder: 0.5, rng: JB.math.rng(7) });
  const b = ai.chooseMove(R.empty(), 'X', { blunder: 0.5, rng: JB.math.rng(7) });
  assert.equal(a, b);
  const casual = exhaust('O', config.levels[0].blunder);
  assert.ok(casual.X > 0, 'a casual AI can lose');
});

/* ---------------------------------------------------------------- physics */
test('SpringGrid: starts at rest with a 4 x 4 lattice and rest-geometry hit testing', () => {
  const g = new SpringGrid(config.physics);
  assert.equal(g.points.length, 16);
  assert.equal(g.energy(), 0);
  assert.equal(g.cellAt(0.5, 0.5), 0);
  assert.equal(g.cellAt(2.99, 2.99), 8);
  assert.equal(g.cellAt(1.5, 0.2), 1);
  assert.equal(g.cellAt(-0.1, 1), -1);
  assert.equal(g.cellAt(3, 1), -1);
  assert.deepEqual(g.cellCenter(4), { x: 1.5, y: 1.5 });
  assert.deepEqual(g.cellQuad(8).map((p) => [p.ox, p.oy]), [[2, 2], [3, 2], [3, 3], [2, 3]]);
});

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
