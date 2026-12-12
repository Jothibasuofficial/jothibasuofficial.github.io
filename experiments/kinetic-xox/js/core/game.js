/**
 * Kinetic XOX game state machine. DOM-free; views subscribe to its events:
 *   'move'   { index, mark, move, board }
 *   'end'    { winner: 'X' | 'O' | 'draw', line, board }
 *   'undo'   { removed: [{ index, mark }] }
 *   'reset'  snapshot
 *   'change' snapshot (after every mutation)
 * Also exports a tiny Scoreboard (Game.Scoreboard).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.Game', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const R = JB.require('pg.kineticXox.rules');

    class Game extends Emitter {
      constructor(opts) {
        super();
        this.starter = (opts && opts.starter) || 'X';
        this._init();
      }

      _init() {
        this.board = R.empty();
        this.history = [];
        this.turn = this.starter;
        this.result = { winner: null, line: null };
      }

      get over() { return !!this.result.winner; }
      get winner() { return this.result.winner; }
      get line() { return this.result.line; }
      get moves() { return this.history.length; }
      get last() { return this.history[this.history.length - 1] || null; }

      canPlay(i) { return !this.over && R.isCell(i) && !this.board[i]; }

      /** Place the current player's mark. Returns false (and changes nothing) for an illegal move. */
      play(i) {
        if (!this.canPlay(i)) return false;
        const mark = this.turn;
        this.board[i] = mark;
        this.history.push({ index: i, mark });
        this.result = R.evaluate(this.board);
        if (!this.over) this.turn = R.other(mark);
        this.emit('move', { index: i, mark, move: this.history.length, board: this.board.slice() });
        if (this.over) this.emit('end', { winner: this.result.winner, line: this.result.line, board: this.board.slice() });
        this.emit('change', this.snapshot());
        return true;
      }

      /** Take back up to `steps` moves (only while the round is still open). Returns the removed moves. */
      undo(steps) {
        const n = Math.min(steps || 1, this.history.length);
        if (!n || this.over) return [];
        const removed = [];
        for (let k = 0; k < n; k++) {
          const m = this.history.pop();
          this.board[m.index] = null;
          removed.push(m);
        }
        this.result = R.evaluate(this.board);
        this.turn = removed[removed.length - 1].mark;
        this.emit('undo', { removed });
        this.emit('change', this.snapshot());
        return removed;
      }

      reset(starter) {
        if (starter) this.starter = starter;
        this._init();
        this.emit('reset', this.snapshot());
        this.emit('change', this.snapshot());
        return this;
      }

      snapshot() {
        return { board: this.board.slice(), turn: this.turn, winner: this.result.winner, line: this.result.line, moves: this.history.length, over: this.over };
      }
    }

    class Scoreboard {
      constructor(init) {
        this.X = 0; this.O = 0; this.draw = 0;
        if (init && typeof init === 'object') ['X', 'O', 'draw'].forEach((k) => { const v = Number(init[k]); if (Number.isFinite(v) && v >= 0) this[k] = Math.floor(v); });
      }
      record(winner) { if (winner === 'X' || winner === 'O' || winner === 'draw') this[winner]++; return this.toJSON(); }
      get rounds() { return this.X + this.O + this.draw; }
      reset() { this.X = 0; this.O = 0; this.draw = 0; return this.toJSON(); }
      toJSON() { return { X: this.X, O: this.O, draw: this.draw }; }
    }

    Game.Scoreboard = Scoreboard;
    return Game;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
