/** Unit tests: kinetic-xox, scoreboard. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JB, R, ai, Game, board, config, SpringGrid } = require('./support');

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

test('Scoreboard: records results, sanitises persisted input', () => {
  const s = new Game.Scoreboard({ X: 2, O: '1', draw: -3, junk: 9 });
  assert.deepEqual(s.toJSON(), { X: 2, O: 1, draw: 0 });
  s.record('X'); s.record('draw'); s.record('nonsense');
  assert.deepEqual(s.toJSON(), { X: 3, O: 1, draw: 1 });
  assert.equal(s.rounds, 5);
  assert.deepEqual(s.reset(), { X: 0, O: 0, draw: 0 });
});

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
