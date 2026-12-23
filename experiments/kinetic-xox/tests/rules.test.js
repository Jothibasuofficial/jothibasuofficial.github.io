/** Unit tests: kinetic-xox, rules. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { R, board, Game } = require('./support');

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
