/** Pointer input. */
JB.module('pg.kineticXox.parts.BoardViewPointer', (JB) => {
  const BoardViewDraw = JB.require('pg.kineticXox.parts.BoardViewDraw');

  class BoardViewPointer extends BoardViewDraw {
    /* ------------------------------------------------------------ input */
    _move(e) {
      const p = this._local(e);
      if (this._last) {
        const d = Math.hypot(p.x - this._last.x, p.y - this._last.y);
        this.speed = Math.max(this.speed, d);
        this.emit('sweep', { speed: d, pointerType: e.pointerType });
      }
      this._last = p;
      const g = this._toGrid(p.x, p.y);
      this.grid.setPointer(g.x, g.y);
      if (e.pointerType !== 'touch') {
        this.showFocus = false;
        this._setHover(this.grid.cellAt(g.x, g.y));
      }
    }

    _down(e) {
      this.emit('gesture');
      const p = this._local(e);
      this._last = p;
      const g = this._toGrid(p.x, p.y);
      if (e.pointerType === 'touch') this.grid.setPointer(g.x, g.y);
    }

    _leave() { this.grid.clearPointer(); this._last = null; this._setHover(-1); }

    _click(e) {
      const p = this._local(e);
      const g = this._toGrid(p.x, p.y);
      const index = this.grid.cellAt(g.x, g.y);
      if (index >= 0) this.focusCell = index;
      this.emit('press', { index, via: 'pointer' });
    }

    _setHover(i) {
      if (i !== this.hover) { this.hover = i; this._dirty = true; }
      this._cursor();
    }

    _cursor() {
      const i = this.hover;
      this.canvas.style.cursor = this.over ? 'pointer' : this.locked ? 'progress' : i < 0 ? 'default' : this.marks[i] ? 'not-allowed' : 'pointer';
    }
  }

  return BoardViewPointer;
});
