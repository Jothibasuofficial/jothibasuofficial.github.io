/**
 * Kinetic XOX rules: pure tic-tac-toe helpers. A board is an array of 9 cells
 * holding 'X', 'O' or null, in reading order (0 = top-left, 8 = bottom-right).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.rules', function () {
    const SIZE = 3;
    const CELLS = SIZE * SIZE;
    const MARKS = Object.freeze(['X', 'O']);
    const LINES = Object.freeze([
      [0, 1, 2], [3, 4, 5], [6, 7, 8],   // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8],   // columns
      [0, 4, 8], [2, 4, 6],              // diagonals
    ].map((l) => Object.freeze(l)));

    const other = (mark) => (mark === 'X' ? 'O' : 'X');
    const empty = () => new Array(CELLS).fill(null);
    const isCell = (i) => Number.isInteger(i) && i >= 0 && i < CELLS;
    const emptyCells = (board) => board.reduce((acc, v, i) => { if (!v) acc.push(i); return acc; }, []);
    const rowCol = (i) => ({ row: Math.floor(i / SIZE), col: i % SIZE });
    const indexOf = (row, col) => row * SIZE + col;

    /** { winner: 'X' | 'O' | 'draw' | null, line: [a, b, c] | null } */
    function evaluate(board) {
      for (const line of LINES) {
        const [a, b, c] = line;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return { winner: board[a], line };
      }
      return board.every(Boolean) ? { winner: 'draw', line: null } : { winner: null, line: null };
    }

    /** Whose turn it is on `board` when `starter` moved first. */
    function turnOf(board, starter) {
      const s = starter || 'X';
      const mine = board.filter((v) => v === s).length;
      const theirs = board.filter((v) => v === other(s)).length;
      return mine > theirs ? other(s) : s;
    }

    /** Move a keyboard focus cell; wraps around the edges. dir: 'up' | 'down' | 'left' | 'right'. */
    function moveFocus(i, dir) {
      const { row, col } = rowCol(isCell(i) ? i : 4);
      const w = (n) => (n + SIZE) % SIZE;
      if (dir === 'up') return indexOf(w(row - 1), col);
      if (dir === 'down') return indexOf(w(row + 1), col);
      if (dir === 'left') return indexOf(row, w(col - 1));
      if (dir === 'right') return indexOf(row, w(col + 1));
      return indexOf(row, col);
    }

    /** Human label for a cell, used by the screen-reader announcer. */
    const describe = (i) => { const { row, col } = rowCol(i); return 'row ' + (row + 1) + ', column ' + (col + 1); };

    return { SIZE, CELLS, MARKS, LINES, other, empty, isCell, emptyCells, rowCol, indexOf, evaluate, turnOf, moveFocus, describe };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
