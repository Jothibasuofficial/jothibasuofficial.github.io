/** From screen to grid and back. */
JB.module('pg.kineticXox.parts.BoardViewSpace', (JB) => {
  const Component = JB.require('core.Component');
  const R = JB.require('pg.kineticXox.rules');

  class BoardViewSpace extends Component {
    /* ------------------------------------------------------------ geometry */
    resize() {
      const r = this.el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const b = this.cfg.board;
      this.w = r.width; this.h = r.height;
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.s = Math.max(40, Math.min(b.maxCell, this.w * b.cellFrac, (this.h - b.padY) / 3));
      this.ox = this.w / 2 - 1.5 * this.s;
      this.oy = this.h / 2 - 1.5 * this.s;
      this._dirty = true;
    }

    _local(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    _toGrid(x, y) { return { x: (x - this.ox) / this.s, y: (y - this.oy) / this.s }; }
    _px(p) { return { x: this.ox + p.x * this.s, y: this.oy + p.y * this.s }; }

    /** Viewport coordinates of a cell's rest centre (used by tests and tooltips). */
    cellClientPoint(i) {
      const r = this.canvas.getBoundingClientRect();
      const { row, col } = R.rowCol(i);
      return { x: r.left + this.ox + (col + 0.5) * this.s, y: r.top + this.oy + (row + 0.5) * this.s };
    }

    playable(i) { return i >= 0 && !this.marks[i] && !this.over && !this.locked; }

    _xy(pt) { return [this.ox + pt[0] * this.s, this.oy + pt[1] * this.s]; }
  }

  return BoardViewSpace;
});
