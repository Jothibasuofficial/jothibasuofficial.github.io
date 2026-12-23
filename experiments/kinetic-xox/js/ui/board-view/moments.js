/** What happens on the board. */
JB.module('pg.kineticXox.parts.BoardViewMoments', (JB) => {
  const R = JB.require('pg.kineticXox.rules');
  const BoardViewPointer = JB.require('pg.kineticXox.parts.BoardViewPointer');

  class BoardViewMoments extends BoardViewPointer {
    /* ------------------------------------------------------------ commands */
    placed(i, mark) {
      this.marks[i] = { mark, born: this.time };
      const c = this.grid.cellCenter(i);
      this.grid.impulse(c.x, c.y, this.grid.opts.impulse, 1.5);
      if (!this.reduced) this.shake = this.cfg.motion.shake * Math.min(1, this.s / this.cfg.board.maxCell);
      this.focusCell = i;
      this._animate(0.7);
      this._cursor();
    }

    celebrate(result) {
      this.over = true;
      this.win = { winner: result.winner, line: result.line, born: this.time };
      if (result.line && !this.reduced) {
        const n = Math.round(this.cfg.motion.confetti / 3);
        result.line.forEach((i, k) => {
          const c = this._px(this.grid.cellCenter(i));
          this.burst.spawn(c.x, c.y, { count: n, speed: this.s * (3 + k * 0.4), gravity: this.s * 7, size: Math.max(4, this.s * 0.055), colors: 5, ttl: 1.6 });
        });
      } else if (!result.line) {
        this.grid.impulse(1.5, 1.5, this.grid.opts.impulse * 1.4, 2.6);
      }
      this._animate(2.4);
      this._cursor();
    }

    clear() {
      this.marks.fill(null);
      this.win = null;
      this.over = false;
      this.denied = null;
      this.burst.clear();
      this.grid.impulse(1.5, 1.5, this.grid.opts.impulse * 1.6, 2.6);
      if (!this.reduced) this.shake = this.cfg.motion.shake * 0.5 * Math.min(1, this.s / this.cfg.board.maxCell);
      this._animate(0.8);
      this._cursor();
    }

    /** Match the drawn marks to a board without animating existing ones (used after undo). */
    sync(board) {
      board.forEach((want, i) => {
        const have = this.marks[i] && this.marks[i].mark;
        if (want !== (have || null)) this.marks[i] = want ? { mark: want, born: this.time - 1 } : null;
      });
      if (!board.some(Boolean) || !this.over) { this.win = null; this.over = false; }
      this._animate(0.3);
      this._cursor();
    }

    deny(i) {
      this.denied = { i, born: this.time };
      if (!this.reduced) this.shake = 7;
      this._animate(0.5);
    }

    setTurn(turn, locked) { this.turn = turn; this.locked = !!locked; this._dirty = true; this._cursor(); }
    setFocus(i) { if (R.isCell(i)) { this.focusCell = i; this.showFocus = true; this._dirty = true; } }
    moveFocus(dir) { this.focusCell = R.moveFocus(this.focusCell, dir); this.showFocus = true; this._setHover(-1); this._dirty = true; return this.focusCell; }
  }

  return BoardViewMoments;
});
