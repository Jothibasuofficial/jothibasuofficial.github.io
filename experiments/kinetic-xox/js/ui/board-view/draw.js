/** Painting one frame. */
JB.module('pg.kineticXox.parts.BoardViewDraw', (JB) => {
  const palette = JB.require('pg.kineticXox.palette');
  const { clamp, lerp, ease } = JB.require('math');
  const rgba = palette.rgba;
  const BoardViewMarks = JB.require('pg.kineticXox.parts.BoardViewMarks');

  class BoardViewDraw extends BoardViewMarks {
    /* ------------------------------------------------------------ drawing */
    _draw(pts) {
      const ctx = this.ctx, C = this.colors, s = this.s;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);
      if (!s) return;
      ctx.save();
      if (this.shake) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

      // 1. echo trail of the lattice (motion blur)
      for (let k = this.trail.length - 1; k >= 1; k--) this._lattice(this.trail[k], rgba(C.text, 0.07 * (1 - k / this.trail.length)), 2, 0, 'inner');

      // 2. chromatic aberration while the pointer is moving fast
      const ab = this.reduced ? 0 : clamp((this.speed - this.cfg.motion.aberrationSpeed) / 25, 0, 1);
      if (ab > 0.01) {
        ctx.globalCompositeOperation = C.dark ? 'screen' : 'multiply';
        this._lattice(pts, rgba(C.x, 0.6 * ab), 2.5, 1 + 3 * ab, 'all');
        this._lattice(pts, rgba(C.o, 0.6 * ab), 2.5, -(1 + 3 * ab), 'all');
        ctx.globalCompositeOperation = 'source-over';
      }

      // 3. the lattice itself: faint frame, strong playfield lines
      this._lattice(pts, rgba(C.text, C.dark ? 0.12 : 0.1), 1.5, 0, 'outer');
      this._lattice(pts, rgba(C.text, C.dark ? 0.3 : 0.24), Math.max(2, s * 0.016), 0, 'inner');

      // 4. cell states: denied flash, hover fill + ghost, keyboard focus
      const turnColor = this.turn === 'X' ? C.x : C.o;
      if (this.denied) {
        const a = 1 - (this.time - this.denied.born) / 0.45;
        if (a > 0) this._fillCell(this.denied.i, rgba(C.danger, 0.16 * a), 0.06); else this.denied = null;
      }
      const ghostAt = this.showFocus ? this.focusCell : this.hover;
      if (this.playable(ghostAt)) {
        this._fillCell(ghostAt, rgba(turnColor, C.dark ? 0.1 : 0.07), 0.06);
        const breathe = this.reduced ? 1 : 0.94 + 0.04 * Math.sin(this.time * 5);
        this._mark(ghostAt, this.turn, 1, C.dark ? 0.26 : 0.2, breathe, false);
      }
      if (this.showFocus) this._focusRing(this.focusCell, this.playable(this.focusCell) ? turnColor : C.muted);

      // 5. marks
      for (let i = 0; i < this.marks.length; i++) {
        const m = this.marks[i];
        if (!m) continue;
        const age = this.time - m.born;
        const p = this.reduced ? 1 : clamp(age / this.cfg.motion.markDraw, 0, 1);
        let scale = this.reduced ? 1 : 0.72 + 0.28 * ease.outBack(clamp(age / 0.45, 0, 1));
        let alpha = 1;
        if (this.win) {
          const wa = this.time - this.win.born;
          if (this.win.line && this.win.line.includes(i)) {
            if (!this.reduced) scale *= 1 + 0.08 * Math.sin(wa * 9) * Math.exp(-wa * 1.4);
          } else {
            alpha = lerp(1, this.win.line ? 0.26 : 0.6, clamp(wa / 0.45, 0, 1));
          }
        }
        this._mark(i, m.mark, p, alpha, scale, true);
      }

      // 6. win line sweep
      if (this.win && this.win.line) this._winLine();

      // 7. confetti
      if (this.burst.alive) this._confetti();
      ctx.restore();
    }
  }

  return BoardViewDraw;
});
