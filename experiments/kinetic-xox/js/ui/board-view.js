/**
 * BoardView: the canvas arena. Owns a SpringGrid (physics) and a Burst
 * (confetti) and renders them with token colours on the shared ticker.
 * It never decides game rules; it reports input and draws what it is told.
 *
 * Emits:
 *   'press'  { index, via }   a click / tap on the canvas (index -1 = outside the board)
 *   'sweep'  { speed }        pointer moved (px per event), for the hover whoosh
 *   'gesture'                 any pointerdown (lets the app unlock audio)
 * Commands: placed(i, mark) · celebrate(result) · clear() · sync(board) · deny(i)
 *           setTurn(turn, locked) · moveFocus(dir) · setFocus(i) · setReducedMotion(on)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.BoardView', function (JB) {
    const Component = JB.require('core.Component');
    const SpringGrid = JB.require('pg.kineticXox.SpringGrid');
    const Burst = JB.require('pg.kineticXox.Burst');
    const R = JB.require('pg.kineticXox.rules');
    const palette = JB.require('pg.kineticXox.palette');
    const { clamp, lerp, ease, rng } = JB.require('math');
    const rgba = palette.rgba;
    const TAU = Math.PI * 2;

    class BoardView extends Component {
      static defaults = { config: null, reducedMotion: false };

      init() {
        const cfg = (this.cfg = this.opts.config);
        this.canvas = this.el.querySelector('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.grid = new SpringGrid(cfg.physics);
        this.burst = new Burst({ rng: rng((Date.now() ^ 0x5bd1e995) >>> 0), max: 400 });
        this.marks = new Array(R.CELLS).fill(null);
        this.win = null;
        this.denied = null;
        this.hover = -1;
        this.focusCell = 4;
        this.showFocus = false;
        this.turn = 'X';
        this.locked = false;
        this.over = false;
        this.shake = 0;
        this.speed = 0;
        this.trail = [];
        this.fps = 60;
        this.time = 0;
        this.w = 0; this.h = 0; this.s = 0; this.ox = 0; this.oy = 0; this.dpr = 1;
        this._last = null;
        this._dirty = true;
        this._animUntil = 0;
        this.colors = palette.read();
        this.setReducedMotion(!!this.opts.reducedMotion);

        this.subscribe(JB.theme, 'change', () => this.recolor());
        if (typeof ResizeObserver === 'function') this.observe(new ResizeObserver(() => this.resize())).observe(this.el);
        this.resize();

        const c = this.canvas;
        this.listen(c, 'pointermove', (e) => this._move(e));
        this.listen(c, 'pointerdown', (e) => this._down(e));
        this.listen(c, 'pointerleave', () => this._leave());
        this.listen(c, 'pointercancel', () => this._leave());
        this.listen(c, 'click', (e) => this._click(e));
        this.listen(c, 'focus', () => { if (c.matches(':focus-visible')) this.showFocus = true; this._dirty = true; });
        this.listen(c, 'blur', () => { this.showFocus = false; this._dirty = true; });
        this.every((dt, now) => this._frame(dt, now));
      }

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

      setReducedMotion(on) {
        this.reduced = !!on;
        this.grid.configure(on ? Object.assign({}, this.cfg.physics, this.cfg.physicsCalm) : this.cfg.physics);
        this.trail.length = 0;
        this._dirty = true;
      }

      recolor() { this.colors = palette.read(); this._dirty = true; }
      stats() { return { energy: this.grid.energy(), fps: this.fps, displacement: this.grid.maxDisplacement() }; }
      _animate(sec) { this._animUntil = Math.max(this._animUntil, this.time + sec); this._dirty = true; }

      /* ------------------------------------------------------------ loop */
      _frame(dt, now) {
        this.time = now / 1000;
        if (dt > 0) this.fps = lerp(this.fps, 1 / dt, 0.08);
        this.speed *= Math.pow(this.cfg.motion.pointerDecay, dt * 60);
        if (this.speed < 0.05) this.speed = 0;
        this.grid.step(dt);
        this.burst.step(dt);
        this.shake = this.shake > 0.2 ? this.shake * Math.exp(-this.cfg.motion.shakeDecay * dt) : 0;

        const live = this.grid.pointer || this.grid.energy() > 1e-6 || this.burst.alive || this.shake || this.speed ||
          this._animUntil > this.time || this.showFocus || (this.hover >= 0 && this.playable(this.hover));
        if (!live && !this._dirty) return;
        this._dirty = false;

        const pts = this.grid.points.map((p) => [p.x, p.y]);
        if (!this.reduced) { this.trail.unshift(pts); if (this.trail.length > this.cfg.motion.trail) this.trail.length = this.cfg.motion.trail; }
        this._draw(pts);
      }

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

      _xy(pt) { return [this.ox + pt[0] * this.s, this.oy + pt[1] * this.s]; }

      /** Stroke rows and columns through the lattice with a Catmull-Rom spline (straight at rest). */
      _lattice(pts, color, width, dx, which) {
        const ctx = this.ctx, n = this.grid.n;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const edge = i === 0 || i === n - 1;
          if ((which === 'inner' && edge) || (which === 'outer' && !edge)) continue;
          const row = [], col = [];
          for (let j = 0; j < n; j++) { row.push(this._xy(pts[i * n + j])); col.push(this._xy(pts[j * n + i])); }
          this._spline(row, dx);
          this._spline(col, dx);
        }
        ctx.stroke();
      }

      _spline(p, dx) {
        const ctx = this.ctx;
        ctx.moveTo(p[0][0] + dx, p[0][1]);
        for (let i = 0; i < p.length - 1; i++) {
          const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
          ctx.bezierCurveTo(
            p1[0] + (p2[0] - p0[0]) / 6 + dx, p1[1] + (p2[1] - p0[1]) / 6,
            p2[0] - (p3[0] - p1[0]) / 6 + dx, p2[1] - (p3[1] - p1[1]) / 6,
            p2[0] + dx, p2[1]);
        }
      }

      /** Warped cell polygon in px, shrunk toward its centre by `inset` (fraction of the cell). */
      _quad(i, inset) {
        const q = this.grid.cellQuad(i).map((p) => [this.ox + p.x * this.s, this.oy + p.y * this.s]);
        const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
        const k = 1 - inset * 2;
        return q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
      }

      _path(q) { const ctx = this.ctx; ctx.beginPath(); q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }

      _fillCell(i, color, inset) { this._path(this._quad(i, inset)); this.ctx.fillStyle = color; this.ctx.fill(); }

      _focusRing(i, color) {
        const ctx = this.ctx;
        ctx.save();
        this._path(this._quad(i, 0.07));
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = this.reduced ? 0 : -this.time * 24;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }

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
    return BoardView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
