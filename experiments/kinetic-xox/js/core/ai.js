/**
 * Kinetic XOX AI: exhaustive minimax with a transposition table.
 * Scores are absolute (from X's point of view) and prefer faster wins and
 * slower losses: win = 10 + empty cells left, loss = -(10 + empty cells left).
 * Tic-tac-toe has fewer than 6,000 reachable positions, so the memo makes every
 * call after the first effectively free.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.ai', function (JB) {
    const R = JB.require('pg.kineticXox.rules');
    const memo = new Map();
    let searched = 0;

    const keyOf = (board, turn) => board.map((v) => v || '-').join('') + turn;

    /** Value of `board` with `turn` to move, from X's perspective. */
    function value(board, turn) {
      const key = keyOf(board, turn);
      const hit = memo.get(key);
      if (hit !== undefined) return hit;
      searched++;
      const { winner } = R.evaluate(board);
      let v;
      if (winner === 'X' || winner === 'O') {
        const left = board.filter((c) => !c).length;
        v = (winner === 'X' ? 1 : -1) * (10 + left);
      } else if (winner === 'draw') {
        v = 0;
      } else {
        const maximise = turn === 'X';
        v = maximise ? -Infinity : Infinity;
        for (let i = 0; i < board.length; i++) {
          if (board[i]) continue;
          board[i] = turn;
          const s = value(board, R.other(turn));
          board[i] = null;
          v = maximise ? Math.max(v, s) : Math.min(v, s);
        }
      }
      memo.set(key, v);
      return v;
    }

    /** Every legal move with its minimax score from `mark`'s perspective (higher is better). */
    function scoreMoves(board, mark) {
      const b = board.slice();
      const sign = mark === 'X' ? 1 : -1;
      return R.emptyCells(b).map((index) => {
        b[index] = mark;
        const score = sign * value(b, R.other(mark));
        b[index] = null;
        return { index, score };
      });
    }

    /** All optimal moves for `mark`. */
    function bestMoves(board, mark) {
      const scored = scoreMoves(board, mark);
      if (!scored.length) return [];
      const top = Math.max(...scored.map((m) => m.score));
      return scored.filter((m) => m.score === top).map((m) => m.index);
    }

    /**
     * Pick a move. `blunder` (0..1) is the chance of a random legal move, which is
     * how the easier levels are made beatable. `rng` makes the choice reproducible.
     */
    function chooseMove(board, mark, opts) {
      const o = Object.assign({ blunder: 0, rng: Math.random }, opts);
      if (R.evaluate(board).winner) return -1;
      const legal = R.emptyCells(board);
      if (!legal.length) return -1;
      if (o.blunder > 0 && o.rng() < o.blunder) return legal[Math.floor(o.rng() * legal.length)];
      const best = bestMoves(board, mark);
      return best[Math.floor(o.rng() * best.length)];
    }

    return { value, scoreMoves, bestMoves, chooseMove, get positions() { return memo.size; }, get searched() { return searched; } };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
