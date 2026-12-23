/** Crosses, noughts, the winning line and confetti. */
JB.module('pg.kineticXox.parts.BoardViewMarks', (JB) => {
  const Burst = JB.require('pg.kineticXox.Burst');
  const palette = JB.require('pg.kineticXox.palette');
  const { clamp, lerp, ease } = JB.require('math');
  const rgba = palette.rgba;
  const BoardViewShapes = JB.require('pg.kineticXox.parts.BoardViewShapes');

  const TAU = Math.PI * 2;

  class BoardViewMarks extends BoardViewShapes {
    /** Draw an X or O in cell i. X arms are anchored to the warped corners so they bend with the grid. */
    _mark(i, mark, progress, alpha, scale, glow) {
      if (progress <= 0 || alpha <= 0) return;
      const ctx = this.ctx, C = this.colors, s = this.s;
      const color = mark === 'X' ? C.x : C.o;
      const lw = Math.max(4, s * this.cfg.board.strokeFrac);
      const k = (this.cfg.board.markFrac / 0.5) * scale;
      const q = this._quad(i, 0);
      const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      if (glow) { ctx.shadowColor = color; ctx.shadowBlur = (C.dark ? 22 : 12) * (0.5 + 0.5 * progress); }
      ctx.beginPath();
      if (mark === 'X') {
        const a = ease.outCubic(clamp(progress * 2, 0, 1)), b = ease.outCubic(clamp(progress * 2 - 1, 0, 1));
        const P = q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
        ctx.moveTo(P[0][0], P[0][1]);
        ctx.lineTo(lerp(P[0][0], P[2][0], a), lerp(P[0][1], P[2][1], a));
        if (b > 0) { ctx.moveTo(P[1][0], P[1][1]); ctx.lineTo(lerp(P[1][0], P[3][0], b), lerp(P[1][1], P[3][1], b)); }
      } else {
        const r = s * this.cfg.board.markFrac * scale;
        const e = ease.outCubic(progress);
        ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * e);
      }
      ctx.stroke();
      ctx.restore();
    }

    _winLine() {
      const ctx = this.ctx, C = this.colors, s = this.s, w = this.win;
      const color = w.winner === 'X' ? C.x : C.o;
      const a = this._px(this.grid.cellCenter(w.line[0])), b = this._px(this.grid.cellCenter(w.line[2]));
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, ext = s * 0.34;
      const A = { x: a.x - ux * ext, y: a.y - uy * ext }, B = { x: b.x + ux * ext, y: b.y + uy * ext };
      const age = this.time - w.born;
      const p = this.reduced ? 1 : ease.outExpo(clamp(age / this.cfg.motion.winSweep, 0, 1));
      const H = { x: lerp(A.x, B.x, p), y: lerp(A.y, B.y, p) };
      const lw = Math.max(5, s * this.cfg.board.strokeFrac * 1.3);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = C.dark ? 28 : 16;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(H.x, H.y); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = rgba('#ffffff', C.dark ? 0.75 : 0.6);
      ctx.lineWidth = lw * 0.32;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(H.x, H.y); ctx.stroke();
      if (p < 1) {
        ctx.shadowColor = color; ctx.shadowBlur = 24;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(H.x, H.y, lw * 0.75, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    _confetti() {
      const ctx = this.ctx, C = this.colors;
      const colors = [C.x, C.o, C.success, C.warning, C.pg];
      ctx.save();
      this.burst.items.forEach((p) => {
        ctx.globalAlpha = Burst.alpha(p);
        ctx.fillStyle = colors[p.color % colors.length];
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.shape === 0) ctx.fillRect(-p.size / 2, -p.size * 0.22, p.size, p.size * 0.44);
        else { ctx.beginPath(); ctx.arc(0, 0, p.size * 0.32, 0, TAU); ctx.fill(); }
      });
      ctx.restore();
    }
  }

  return BoardViewMarks;
});
