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
JB.module('pg.kineticXox.BoardView', (JB) => {
  const SpringGrid = JB.require('pg.kineticXox.SpringGrid');
  const Burst = JB.require('pg.kineticXox.Burst');
  const R = JB.require('pg.kineticXox.rules');
  const palette = JB.require('pg.kineticXox.palette');
  const { lerp, rng } = JB.require('math');
  const BoardViewMoments = JB.require('pg.kineticXox.parts.BoardViewMoments');

  class BoardView extends BoardViewMoments {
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
  }
  return BoardView;
});
