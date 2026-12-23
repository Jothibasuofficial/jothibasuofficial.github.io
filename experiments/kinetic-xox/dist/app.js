/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/config.js ---- */
/**
 * Kinetic XOX: every tunable constant and every piece of copy lives here.
 * Physics values are in grid units (1 = one cell) and seconds, so the feel is
 * identical on any screen size and frame rate. The original per-frame values
 * (spring 0.12, friction 0.94, push 12px at a 160px radius on a ~184px cell,
 * 60 fps) were converted to these continuous equivalents.
 */
JB.module('pg.kineticXox.config', () => {
  return {
    id: 'kinetic-xox',
    storeNs: 'jb.kinetic-xox',

    board: {
      cellFrac: 0.27,        // cell size relative to the stage width (capped by height and maxCell)
      maxCell: 190,          // px
      padY: 120,             // px reserved for the status pill and hint row
      markFrac: 0.28,        // mark radius relative to the cell (original: spacing * 0.28)
      strokeFrac: 0.058,     // mark stroke width relative to the cell
    },

    /** Spring lattice (4 x 4 points for a 3 x 3 board). */
    physics: { size: 3, hz: 120, stiffness: 432, damping: 3.7, radius: 0.87, force: 200, impulse: 2.4 },
    /** prefers-reduced-motion: same lattice, far less push and near-critical damping. */
    physicsCalm: { damping: 18, force: 60, impulse: 0.6 },

    motion: {
      markDraw: 0.42,        // s, stroke-draw duration of a new mark
      winSweep: 0.6,         // s, win-line sweep
      shake: 25,             // px, screen shake on impact (original value), scaled down on small boards
      shakeDecay: 6.3,       // 1/s  (0.9 per 60 fps frame)
      pointerDecay: 0.92,    // per 60 fps frame, pointer speed falloff
      aberrationSpeed: 15,   // px per move event before the RGB split kicks in
      trail: 5,              // lattice echo frames
      confetti: 90,          // particles per win
      aiDelay: 460,          // ms "thinking" pause before the AI answers
    },

    audio: {
      master: 0.25,
      hoverSpeed: 8,         // px per pointer event before the sweep "whoosh" plays
      hoverThrottle: 50,     // ms between whooshes
      lookahead: 0.3,        // s of music scheduled ahead of the audio clock
      tick: 40,              // ms scheduler interval
      tempo: { min: 0.5, max: 2, step: 0.1 },
    },

    modes: [
      { id: 'pvp', label: '2 players' },
      { id: 'ai', label: 'vs AI' },
    ],

    /** blunder = probability the AI plays a random legal move instead of the minimax best. */
    levels: [
      { id: 'casual', label: 'Casual', blunder: 0.5 },
      { id: 'sharp', label: 'Sharp', blunder: 0.15 },
      { id: 'unbeatable', label: 'Unbeatable', blunder: 0 },
    ],

    players: {
      pvp: { X: 'Player X', O: 'Player O' },
      ai: { X: 'You', O: 'AI' },
    },

    copy: {
      gateTitle: 'Kinetic Arena',
      gateSub: 'Engage neural interface · click to start',
      toMove: (name, mark) => name + ' to move',
      thinking: 'AI is thinking…',
      wins: (name) => name === 'You' ? 'You win!' : name + ' wins',
      draw: 'Draw',
      again: 'Tap the board or press Enter for the next round',
      toast: {
        pvpWin: (mark) => mark + ' takes the round',
        humanWin: 'You beat the minimax. Nice.',
        aiWin: 'The AI takes this one',
        draw: 'Draw. Nobody blinked.',
      },
      fx: { idle: 'Idle', steady: 'Steady BGM', hover: 'FX hover', impact: 'FX impact', win: 'FX fanfare', draw: 'FX draw', muted: 'Muted' },
      audio: { waiting: 'Waiting', online: 'Online', muted: 'Muted', unsupported: 'Unavailable' },
    },
  };
});

/* ---- js/data/tracks.js ---- */
/**
 * Kinetic XOX: the background-music score. Four original tracks, each a loop
 * of phrases; every note carries its Carnatic swara label for the scope view.
 * `speed` is the note length in seconds at tempo 1.
 */
JB.module('pg.kineticXox.tracks', () => {
  const F = {
    A3: 220.0, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, AS4: 466.16,
    B4: 493.88, C5: 523.25, CS5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, FS5: 739.99, G5: 783.99, GS5: 830.61, A5: 880.0,
    B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51,
  };

  const tracks = [
    {
      id: 'revenge', name: 'Raga of Revenge', tone: 'accent',
      voice: { type: 'sine', cutoff: 1200, q: 1 },
      phrases: [
        { swaras: ['PA', 'DHA', 'NI', 'GA', 'RE', 'SA', 'RE', 'NI', 'SA'], notes: [F.A4, F.AS4, F.C5, F.F5, F.E5, F.D5, F.E5, F.C5, F.D5], speed: 0.26 },
        { swaras: ['PA', 'DHA', 'NI', 'GA', 'RE', 'SA', 'RE', 'SA', 'RE'], notes: [F.A4, F.AS4, F.C5, F.F5, F.E5, F.D5, F.E5, F.D5, F.E5], speed: 0.26 },
        { swaras: ['MA', 'MA', 'MA', 'RE', 'RE', 'SA'], notes: [F.G5, F.G5, F.G5, F.E5, F.E5, F.D5], speed: 0.22 },
        { swaras: ['NI', 'GA', 'RE', 'SA', 'NI', 'DHA', 'PA'], notes: [F.C5, F.F5, F.E5, F.D5, F.C5, F.AS4, F.A4], speed: 0.28 },
      ],
    },
    {
      id: 'whistle', name: 'Hero Whistle', tone: 'pink',
      voice: { type: 'sine', cutoff: 3500, q: 10 },
      phrases: [
        { swaras: ['SA', 'GA', 'PA', 'SA↑', 'PA', 'GA', 'SA'], notes: [F.C5, F.E5, F.G5, F.C6, F.G5, F.E5, F.C5], speed: 0.22 },
        { swaras: ['GA', 'PA', 'DHA', 'PA', 'GA', 'RE'], notes: [F.E5, F.G5, F.A5, F.G5, F.E5, F.D5], speed: 0.22 },
        { swaras: ['SA', 'RE', 'GA', 'PA', 'DHA', 'PA'], notes: [F.C5, F.D5, F.E5, F.G5, F.A5, F.G5], speed: 0.22 },
        { swaras: ['PA', 'GA', 'RE', 'SA'], notes: [F.G5, F.E5, F.D5, F.C5], speed: 0.25 },
      ],
    },
    {
      id: 'anthem', name: 'Arena Anthem', tone: 'success',
      voice: { type: 'sawtooth', cutoff: 900, q: 6 },
      phrases: [
        { swaras: ['SA', 'SA', 'PA', 'PA', 'DHA', 'PA', 'GA'], notes: [F.C5, F.C5, F.G5, F.G5, F.A5, F.G5, F.E5], speed: 0.23 },
        { swaras: ['GA', 'GA', 'PA', 'DHA', 'SA↑', 'DHA', 'PA'], notes: [F.E5, F.E5, F.G5, F.A5, F.C6, F.A5, F.G5], speed: 0.23 },
        { swaras: ['SA↑', 'DHA', 'PA', 'GA', 'PA', 'DHA'], notes: [F.C6, F.A5, F.G5, F.E5, F.G5, F.A5], speed: 0.23 },
        { swaras: ['PA', 'GA', 'RE', 'SA'], notes: [F.G5, F.E5, F.D5, F.C5], speed: 0.25 },
      ],
    },
    {
      id: 'pulse', name: 'Dark Pulse', tone: 'accent',
      voice: { type: 'triangle', cutoff: 600, q: 8 },
      phrases: [
        { swaras: ['SA', '---', 'SA', '---', 'PA', '---', 'GA'], notes: [F.C4, F.C4, F.G4, F.E4, F.D4, F.C4, F.B4], speed: 0.35 },
        { swaras: ['RE', 'GA', 'RE', 'SA'], notes: [F.D5, F.E5, F.D5, F.C5], speed: 0.28 },
        { swaras: ['PA', 'GA', 'RE', 'SA'], notes: [F.G4, F.E4, F.D4, F.C4], speed: 0.3 },
        { swaras: ['SA', 'PA', 'SA'], notes: [F.C4, F.G4, F.C4], speed: 0.4 },
      ],
    },
  ];

  /** Short sound effects (frequencies in Hz, durations in s). */
  const sfx = {
    hover: { type: 'sine', base: 700, perPx: 0.6, drop: 0.8, dur: 0.14, gain: 0.012 },
    impact: { type: 'triangle', from: 146.83, to: 40, dur: 0.45, gain: 0.3 },
    win: { type: 'triangle', notes: [F.C5, F.E5, F.G5, F.C6], step: 0.09, dur: 0.32, gain: 0.07 },
    draw: { type: 'sine', notes: [F.E5, F.C5, F.A4], step: 0.14, dur: 0.3, gain: 0.05 },
    deny: { type: 'square', from: 180, to: 120, dur: 0.12, gain: 0.03 },
  };

  return { F, tracks, sfx };
});

/* ---- js/core/rules.js ---- */
/**
 * Kinetic XOX rules: pure tic-tac-toe helpers. A board is an array of 9 cells
 * holding 'X', 'O' or null, in reading order (0 = top-left, 8 = bottom-right).
 */
JB.module('pg.kineticXox.rules', () => {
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

/* ---- js/core/ai.js ---- */
/**
 * Kinetic XOX AI: exhaustive minimax with a transposition table.
 * Scores are absolute (from X's point of view) and prefer faster wins and
 * slower losses: win = 10 + empty cells left, loss = -(10 + empty cells left).
 * Tic-tac-toe has fewer than 6,000 reachable positions, so the memo makes every
 * call after the first effectively free.
 */
JB.module('pg.kineticXox.ai', (JB) => {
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

/* ---- js/core/game.js ---- */
/**
 * Kinetic XOX game state machine. DOM-free; views subscribe to its events:
 *   'move'   { index, mark, move, board }
 *   'end'    { winner: 'X' | 'O' | 'draw', line, board }
 *   'undo'   { removed: [{ index, mark }] }
 *   'reset'  snapshot
 *   'change' snapshot (after every mutation)
 * Also exports a tiny Scoreboard (Game.Scoreboard).
 */
JB.module('pg.kineticXox.Game', (JB) => {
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

/* ---- js/core/spring-grid/physics.js ---- */
/** Pushing and settling. */
JB.module('pg.kineticXox.parts.SpringGridPhysics', (JB) => {
  const { spring } = JB.require('math');

  class SpringGridPhysics {
    /** Instant radial kick (a mark landing, a reset shockwave). */
    impulse(x, y, strength, radius) {
      const s = strength == null ? this.opts.impulse : strength;
      const rad = radius || 1.4;
      this.points.forEach((p) => {
        const dx = p.x - x, dy = p.y - y;
        const d = Math.hypot(dx, dy);
        if (d >= rad || d < 1e-6) return;
        const f = (1 - d / rad) * s;
        p.vx += (dx / d) * f;
        p.vy += (dy / d) * f;
      });
      return this;
    }

    /** Advance by dt seconds using fixed sub-steps. Returns the number of sub-steps taken. */
    step(dt) {
      const h = 1 / this.opts.hz;
      this._acc = Math.min(this._acc + Math.max(0, dt || 0), h * this.opts.maxSteps);
      let n = 0;
      while (this._acc >= h - 1e-9) { this._sub(h); this._acc -= h; n++; }
      return n;
    }

    _sub(h) {
      const o = this.opts, P = this.pointer;
      for (const p of this.points) {
        if (P) {
          const dx = p.x - P.x, dy = p.y - P.y;
          const d = Math.hypot(dx, dy);
          if (d < o.radius && d > 1e-6) {
            const f = (1 - d / o.radius) * o.force * h;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }
        const sx = spring(p.x, p.vx, p.ox, o.stiffness, o.damping, h);
        const sy = spring(p.y, p.vy, p.oy, o.stiffness, o.damping, h);
        p.x = sx.x; p.vx = sx.v; p.y = sy.x; p.vy = sy.v;
      }
    }

    /** Total kinetic + spring energy (per unit mass). 0 at rest. */
    energy() {
      const k = this.opts.stiffness;
      return this.points.reduce((e, p) => {
        const dx = p.x - p.ox, dy = p.y - p.oy;
        return e + 0.5 * (p.vx * p.vx + p.vy * p.vy) + 0.5 * k * (dx * dx + dy * dy);
      }, 0);
    }

    maxDisplacement() { return this.points.reduce((m, p) => Math.max(m, Math.hypot(p.x - p.ox, p.y - p.oy)), 0); }

    /** Snap every point back to rest. */
    settle() { this.points.forEach((p) => { p.x = p.ox; p.y = p.oy; p.vx = 0; p.vy = 0; }); this._acc = 0; return this; }
  }

  return SpringGridPhysics;
});

/* ---- js/core/spring-grid.js ---- */
/**
 * SpringGrid: the kinetic lattice behind the board. (size + 1)^2 points, each
 * tied to its rest position by a damped spring and pushed away from a pointer.
 * Works in grid units (1 = one cell) with a fixed physics step, so it behaves
 * the same at any resolution or frame rate and can be unit-tested headlessly.
 *
 *   const g = new SpringGrid({ size: 3 });
 *   g.setPointer(1.4, 1.2); g.step(dt); g.cellCenter(4) -> { x, y }
 */
JB.module('pg.kineticXox.SpringGrid', (JB) => {
  const SpringGridPhysics = JB.require('pg.kineticXox.parts.SpringGridPhysics');

  const DEFAULTS = { size: 3, hz: 120, stiffness: 432, damping: 3.7, radius: 0.87, force: 200, impulse: 2.4, maxSteps: 12 };

  class SpringGrid extends SpringGridPhysics {
    constructor(opts) {
      super();
        this.opts = Object.assign({}, DEFAULTS, opts);
      this.n = this.opts.size + 1;
      this.pointer = null;
      this._acc = 0;
      this.points = [];
      for (let r = 0; r < this.n; r++) {
        for (let c = 0; c < this.n; c++) this.points.push({ ox: c, oy: r, x: c, y: r, vx: 0, vy: 0 });
      }
    }

    configure(patch) { Object.assign(this.opts, patch); return this; }
    point(row, col) { return this.points[row * this.n + col]; }

    setPointer(x, y) { this.pointer = { x, y }; return this; }
    clearPointer() { this.pointer = null; return this; }

    /** The four (warped) corners of cell i, clockwise from top-left. */
    cellQuad(i) {
      const r = Math.floor(i / this.opts.size), c = i % this.opts.size;
      return [this.point(r, c), this.point(r, c + 1), this.point(r + 1, c + 1), this.point(r + 1, c)];
    }

    /** Warped centre of cell i (average of its corners, as in the original). */
    cellCenter(i) {
      const q = this.cellQuad(i);
      return { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 };
    }

    /** Rest-geometry hit test: which cell contains (x, y)? -1 when outside the board. */
    cellAt(x, y) {
      const s = this.opts.size;
      if (!(x >= 0 && y >= 0 && x < s && y < s)) return -1;
      return Math.floor(y) * s + Math.floor(x);
    }
  }

  SpringGrid.DEFAULTS = DEFAULTS;
  return SpringGrid;
});

/* ---- js/core/particles.js ---- */
/**
 * Burst: a tiny deterministic particle system for the win confetti.
 * Pure numbers in, pure numbers out; the renderer decides what a particle looks like.
 *
 *   const b = new Burst({ rng: JB.math.rng(1) });
 *   b.spawn(x, y, { count: 60, speed: 400, gravity: 900 }); b.step(dt); b.items
 */
JB.module('pg.kineticXox.Burst', () => {
  class Burst {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.max = o.max || 500;
      this.items = [];
    }

    spawn(x, y, opts) {
      const o = Object.assign({ count: 40, speed: 360, spread: Math.PI * 2, angle: -Math.PI / 2, gravity: 900, drag: 2.2, ttl: 1.4, size: 7, colors: 4 }, opts);
      const r = this.rng;
      for (let i = 0; i < o.count; i++) {
        const a = o.angle + (r() - 0.5) * o.spread;
        const sp = o.speed * (0.35 + r() * 0.85);
        this.items.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          rot: r() * Math.PI * 2, vr: (r() - 0.5) * 14,
          size: o.size * (0.55 + r() * 0.8), life: 0, ttl: o.ttl * (0.6 + r() * 0.6),
          gravity: o.gravity, drag: o.drag, color: Math.floor(r() * o.colors), shape: r() < 0.6 ? 0 : 1,
        });
      }
      if (this.items.length > this.max) this.items.splice(0, this.items.length - this.max);
      return this;
    }

    step(dt) {
      if (!this.items.length) return 0;
      this.items = this.items.filter((p) => {
        p.life += dt;
        if (p.life >= p.ttl) return false;
        const k = Math.exp(-p.drag * dt);
        p.vx *= k;
        p.vy = p.vy * k + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        return true;
      });
      return this.items.length;
    }

    /** 1 at birth, fading to 0 at end of life. */
    static alpha(p) { const t = p.life / p.ttl; return t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; }

    get alive() { return this.items.length; }
    clear() { this.items.length = 0; return this; }
  }
  return Burst;
});

/* ---- js/core/sequencer.js ---- */
/**
 * Sequencer: turns the track data into timed note events. Pure and clock-free:
 * the caller passes the start time (the audio clock in the browser, any number
 * in tests) and gets back exactly what to play and when.
 *
 *   const seq = new Sequencer(tracks); seq.setTempo(1.5);
 *   const phrase = seq.next(ctx.currentTime);  // { notes: [{ time, dur, freq, swara }], drones, end }
 * Tempo is a speed multiplier: 2 plays twice as fast, 0.5 half as fast.
 */
JB.module('pg.kineticXox.Sequencer', (JB) => {
  const { clamp } = JB.require('math');

  class Sequencer {
    constructor(tracks, opts) {
      if (!Array.isArray(tracks) || !tracks.length) throw new TypeError('Sequencer needs at least one track');
      const o = Object.assign({ minTempo: 0.5, maxTempo: 2 }, opts);
      this.tracks = tracks;
      this.min = o.minTempo; this.max = o.maxTempo;
      this.track = 0; this.phrase = 0; this.tempo = 1;
    }

    setTrack(i) {
      const n = this.tracks.length;
      this.track = ((Math.floor(Number(i) || 0) % n) + n) % n;
      this.phrase = 0;
      return this.track;
    }

    setTempo(t) { this.tempo = clamp(Number(t) || 1, this.min, this.max); return this.tempo; }

    get current() { return this.tracks[this.track]; }

    /** Events for the next phrase starting at `start`; advances (and wraps) the phrase pointer. */
    next(start) {
      const tr = this.current;
      if (this.phrase >= tr.phrases.length) this.phrase = 0;
      const index = this.phrase;
      const ph = tr.phrases[index];
      const dur = ph.speed / this.tempo;
      const notes = ph.notes.map((freq, i) => ({ time: start + i * dur, dur, freq, swara: ph.swaras[i], index: i }));
      const length = notes.length * dur;
      const drones = [ph.notes[0] / 2, ph.notes[ph.notes.length - 1] / 2]
        .filter((f) => Number.isFinite(f))
        .map((freq) => ({ freq, start, end: start + length }));
      this.phrase = (index + 1) % tr.phrases.length;
      return { track: this.track, phrase: index, voice: tr.voice, tone: tr.tone, notes, drones, start, length, end: start + length };
    }
  }
  return Sequencer;
});

/* ---- js/ui/palette.js ---- */
/**
 * Palette: reads the design tokens the canvas renderers need, so canvas colours
 * always match the CSS (and the current light/dark theme). Re-read on JB.theme.onChange.
 */
JB.module('pg.kineticXox.palette', () => {
  const TOKENS = { x: '--jb-pink', o: '--jb-blue', text: '--jb-text', muted: '--jb-muted', subtle: '--jb-subtle', line: '--jb-line', lineStrong: '--jb-line-strong', bg: '--jb-bg', surface: '--jb-surface', accent: '--jb-accent', success: '--jb-success', warning: '--jb-warning', danger: '--jb-danger' };

  function read() {
    const root = getComputedStyle(document.documentElement);
    const out = {};
    Object.keys(TOKENS).forEach((k) => { out[k] = root.getPropertyValue(TOKENS[k]).trim() || '#888888'; });
    out.pg = getComputedStyle(document.body).getPropertyValue('--pg-color').trim() || out.accent;
    out.dark = document.documentElement.classList.contains('dark');
    return out;
  }

  const cache = new Map();
  /** Any CSS colour (#rgb, #rrggbb, rgb()) with a new alpha, as an rgba() string. */
  function rgba(color, a) {
    let rgb = cache.get(color);
    if (!rgb) {
      const c = String(color).trim();
      let m;
      if ((m = c.match(/^#([0-9a-f]{3})$/i))) rgb = m[1].split('').map((h) => parseInt(h + h, 16));
      else if ((m = c.match(/^#([0-9a-f]{6})/i))) rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
      else if ((m = c.match(/rgba?\(([^)]+)\)/i))) rgb = m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
      else rgb = [128, 128, 128];
      cache.set(color, rgb);
    }
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  }

  return { read, rgba, TOKENS };
});

/* ---- js/ui/segmented.js ---- */
/**
 * Segmented: drives a shared `.jb-seg` group of `<button data-value>` with a
 * sliding `.jb-seg-thumb`. Emits 'change' (value) on user selection only.
 *   <div class="jb-seg"><button data-value="a">A</button><button data-value="b">B</button></div>
 */
JB.module('pg.kineticXox.Segmented', (JB) => {
  const Component = JB.require('core.Component');

  class Segmented extends Component {
    init() {
      this.buttons = Array.from(this.el.querySelectorAll('button[data-value]'));
      this.thumb = this.el.querySelector('.jb-seg-thumb') || document.createElement('span');
      this.thumb.className = 'jb-seg-thumb';
      this.thumb.setAttribute('aria-hidden', 'true');
      this.el.prepend(this.thumb);
      const on = this.buttons.find((b) => b.getAttribute('aria-pressed') === 'true') || this.buttons[0];
      this.value = on ? on.dataset.value : null;
      this.listen(this.el, 'click', 'button[data-value]', (e, b) => this.set(b.dataset.value, true));
      if (typeof ResizeObserver === 'function') this.observe(new ResizeObserver(() => this.place())).observe(this.el);
      this.place();
    }

    set(value, fromUser) {
      if (!this.buttons.some((b) => b.dataset.value === value)) return false;
      const changed = value !== this.value;
      this.value = value;
      this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === value)));
      this.place();
      if (changed && fromUser) this.emit('change', value);
      return changed;
    }

    place() {
      const b = this.buttons.find((x) => x.dataset.value === this.value);
      if (!b || !b.offsetWidth) return;
      const left = b.getBoundingClientRect().left - this.el.getBoundingClientRect().left - this.el.clientLeft;
      this.thumb.style.width = b.offsetWidth + 'px';
      this.thumb.style.transform = 'translateX(' + left.toFixed(1) + 'px)';
    }
  }
  return Segmented;
});

/* ---- js/ui/board-view/space.js ---- */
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

/* ---- js/ui/board-view/shapes.js ---- */
/** Lines, curves and cells. */
JB.module('pg.kineticXox.parts.BoardViewShapes', (JB) => {
  const BoardViewSpace = JB.require('pg.kineticXox.parts.BoardViewSpace');

  class BoardViewShapes extends BoardViewSpace {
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
  }

  return BoardViewShapes;
});

/* ---- js/ui/board-view/marks.js ---- */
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

/* ---- js/ui/board-view/draw.js ---- */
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

/* ---- js/ui/board-view/pointer.js ---- */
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

/* ---- js/ui/board-view/moments.js ---- */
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

/* ---- js/ui/board-view.js ---- */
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

/* ---- js/ui/synth/voices.js ---- */
/** Sounds and phrases. */
JB.module('pg.kineticXox.parts.SynthVoices', (JB) => {
  const Component = JB.require('core.Component');

  class SynthVoices extends Component {
    _at(time, fn) {
      const ms = Math.max(0, (time - this.ctx.currentTime) * 1000);
      const id = setTimeout(() => { this._timers.delete(id); fn(); }, ms);
      this._timers.add(id);
    }

    _voice(type, freq, t0, t1, peak, cutoff, q) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, t0);
      filter.Q.value = q;
      osc.connect(filter); filter.connect(gain); gain.connect(this.master);
      const v = { osc, gain };
      this._voices.add(v);
      osc.onended = () => this._voices.delete(v);
      osc.start(t0);
      osc.stop(t1);
      return v;
    }

    _playPhrase(ph) {
      const voice = ph.voice;
      ph.notes.forEach((n) => {
        const v = this._voice(voice.type, n.freq, n.time, n.time + n.dur + 0.1, 0.04, voice.cutoff, voice.q);
        v.gain.gain.setValueAtTime(0, n.time);
        v.gain.gain.linearRampToValueAtTime(0.04, n.time + 0.02);
        v.gain.gain.exponentialRampToValueAtTime(0.0001, n.time + n.dur * 0.9);
        this._at(n.time, () => this.emit('note', { swara: n.swara, tone: ph.tone, index: n.index }));
      });
      ph.drones.forEach((d) => {
        const v = this._voice('sine', d.freq, d.start, d.end + 0.1, 0.02, 150, 1);
        const g = v.gain.gain;
        g.setValueAtTime(0, d.start);
        g.linearRampToValueAtTime(0.02, d.start + Math.min(0.4, ph.length / 2));
        g.setValueAtTime(0.02, Math.max(d.start + 0.41, d.end - 0.2));
        g.linearRampToValueAtTime(0, d.end + 0.05);
      });
      this._at(ph.start, () => this.emit('phrase', { track: ph.track, phrase: ph.phrase }));
    }

    /* ------------------------------------------------------------ sound effects */
    _sfxReady() { return !!this.ctx && !this.muted; }

    _sweep(type, from, to, dur, peak, curve) {
      const ctx = this.ctx, t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      if (curve === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
      else osc.frequency.linearRampToValueAtTime(to, t + dur);
      gain.gain.setValueAtTime(peak, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain); gain.connect(this.master);
      osc.start(t); osc.stop(t + dur);
    }
  }

  return SynthVoices;
});

/* ---- js/ui/synth/effects.js ---- */
/** Sound effects of the game. */
JB.module('pg.kineticXox.parts.SynthEffects', (JB) => {
  const SynthVoices = JB.require('pg.kineticXox.parts.SynthVoices');

  class SynthEffects extends SynthVoices {
    /** Cursor whoosh: pitch rises with pointer speed (px per event). */
    hover(speed, label) {
      if (!this._sfxReady()) return false;
      const h = this.sfx.hover, f = h.base + speed * h.perPx;
      this._sweep(h.type, f, f * h.drop, h.dur, h.gain, 'exp');
      this.emit('fx', { kind: 'hover', label: label || 'X' });
      return true;
    }

    /** Low triangle thud on every placement and reset. */
    impact() {
      if (!this._sfxReady()) return false;
      const s = this.sfx.impact;
      this._sweep(s.type, s.from, s.to, s.dur, s.gain, 'linear');
      this.emit('fx', { kind: 'impact', label: 'SA' });
      return true;
    }

    _arp(def, kind, label) {
      if (!this._sfxReady()) return false;
      const t = this.ctx.currentTime;
      def.notes.forEach((f, i) => {
        const t0 = t + 0.05 + i * def.step;
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = def.type;
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(def.gain, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + def.dur);
        osc.connect(gain); gain.connect(this.master);
        osc.start(t0); osc.stop(t0 + def.dur + 0.02);
      });
      this.emit('fx', { kind, label });
      return true;
    }

    win() { return this._arp(this.sfx.win, 'win', 'SA↑'); }
    draw() { return this._arp(this.sfx.draw, 'draw', 'PA'); }

    deny() {
      if (!this._sfxReady()) return false;
      const s = this.sfx.deny;
      this._sweep(s.type, s.from, s.to, s.dur, s.gain, 'linear');
      return true;
    }
  }

  return SynthEffects;
});

/* ---- js/ui/synth/music.js ---- */
/** Background music. */
JB.module('pg.kineticXox.parts.SynthMusic', (JB) => {
  const SynthEffects = JB.require('pg.kineticXox.parts.SynthEffects');

  class SynthMusic extends SynthEffects {
    setMusic(on) { this.music = !!on; if (this.music) this._restartMusic(); else this._stopMusic(); return this.music; }
    setTrack(i) { const t = this.seq.setTrack(i); this._restartMusic(); return t; }
    setTempo(t) { const v = this.seq.setTempo(t); this._restartMusic(); return v; }

    /* ------------------------------------------------------------ music */
    _restartMusic() {
      this._stopMusic();
      if (!this.ctx || !this.music || this.muted) return;
      this.nextTime = this.ctx.currentTime + 0.08;
      this._schedule();
    }

    _stopMusic() {
      this._timers.forEach(clearTimeout);
      this._timers.clear();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this._voices.forEach((v) => {
        try { v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, 0.015); v.osc.stop(now + 0.08); } catch (e) { /* already stopped */ }
      });
      this._voices.clear();
    }

    _schedule() {
      if (!this.ctx || !this.music || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.nextTime < now) this.nextTime = now + 0.05;   // recovered from a stall
      while (this.nextTime < now + this.cfg.audio.lookahead) {
        const ph = this.seq.next(this.nextTime);
        this._playPhrase(ph);
        this.nextTime = ph.end;
      }
    }
  }

  return SynthMusic;
});

/* ---- js/ui/synth.js ---- */
/**
 * Synth: the arena's Web Audio engine. Nothing is created until unlock() is
 * called from a user gesture (browser autoplay rules, and good manners).
 *   master gain -> analyser (for the scope) -> destination
 * Music: a lookahead scheduler pulls phrases from the pure Sequencer and plays
 * them against the audio clock (drift-free at any tempo).
 * Emits: 'status' (waiting|online|muted|unsupported), 'note' { swara, tone },
 *        'phrase', 'fx' { kind, label }
 */
JB.module('pg.kineticXox.Synth', (JB) => {
  const Sequencer = JB.require('pg.kineticXox.Sequencer');
  const SynthMusic = JB.require('pg.kineticXox.parts.SynthMusic');

  class Synth extends SynthMusic {
    static defaults = { config: null, tracks: null, sfx: null };

    init() {
      this.cfg = this.opts.config;
      this.sfx = this.opts.sfx;
      this.seq = new Sequencer(this.opts.tracks, { minTempo: this.cfg.audio.tempo.min, maxTempo: this.cfg.audio.tempo.max });
      this.ctx = null;
      this.master = null;
      this.analyser = null;
      this.muted = false;
      this.music = true;
      this.nextTime = 0;
      this._voices = new Set();
      this._timers = new Set();
      this.addCleanup(() => { this._stopMusic(); if (this.ctx) this.ctx.close(); });
    }

    get unlocked() { return !!this.ctx; }
    get status() { return this._unsupported ? 'unsupported' : !this.ctx ? 'waiting' : this.muted ? 'muted' : 'online'; }
    get running() { return !!this.ctx && this.ctx.state === 'running'; }

    /** Create the audio graph. Must be called from a user gesture. Idempotent. */
    unlock() {
      if (this.ctx) { if (!this.muted && this.ctx.state === 'suspended') this.ctx.resume().then(() => this._restartMusic(), () => {}); return true; }
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) { this._unsupported = true; this.emit('status', this.status); return false; }
      try { this.ctx = new AC(); } catch (e) { this._unsupported = true; this.emit('status', this.status); return false; }
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.setValueAtTime(this.cfg.audio.master, ctx.currentTime);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.6;
      this.master.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      this.interval(() => this._schedule(), this.cfg.audio.tick);
      this.listen(document, 'visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) { this._stopMusic(); this.ctx.suspend(); }
        else if (!this.muted) this.ctx.resume().then(() => this._restartMusic(), () => {});
      });
      if (this.muted) ctx.suspend();
      else if (ctx.state === 'suspended') ctx.resume().then(() => this._restartMusic(), () => {});
      this._restartMusic();
      this.emit('status', this.status);
      return true;
    }

    setMuted(on) {
      this.muted = !!on;
      if (this.ctx) {
        if (this.muted) { this._stopMusic(); this.ctx.suspend(); }
        else this.ctx.resume().then(() => this._restartMusic(), () => {});
      }
      this.emit('status', this.status);
      return this.muted;
    }
  }
  return Synth;
});

/* ---- js/ui/scope-view/draw.js ---- */
/** Painting the scope. */
JB.module('pg.kineticXox.parts.ScopeViewDraw', (JB) => {
  const Component = JB.require('core.Component');
  const palette = JB.require('pg.kineticXox.palette');
  const rgba = palette.rgba;

  class ScopeViewDraw extends Component {
    _resize() {
      const r = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = r.width; this.h = r.height;
      this.canvas.width = Math.max(1, Math.round(r.width * this.dpr));
      this.canvas.height = Math.max(1, Math.round(r.height * this.dpr));
    }

    _draw(dt) {
      const ctx = this.ctx, C = this.colors, w = this.w, h = this.h;
      if (!w || !h) return;
      this.t += dt;
      this.kick = Math.max(0, (this.kick || 0) - dt * 3);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // centre rule
      ctx.strokeStyle = rgba(C.accent, 0.14);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, C.o);
      grad.addColorStop(0.5, C.x);
      grad.addColorStop(1, C.success);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6 + this.kick * 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();

      const an = this.synth.analyser;
      if (an && this.synth.running && !this.synth.muted) {
        if (!this.buf || this.buf.length !== an.fftSize) this.buf = new Uint8Array(an.fftSize);
        an.getByteTimeDomainData(this.buf);
        const n = this.buf.length, gain = 2.6;
        for (let i = 0; i < n; i += 2) {
          const x = (i / (n - 1)) * w;
          const y = h / 2 + ((this.buf[i] - 128) / 128) * (h / 2) * gain;
          i ? ctx.lineTo(x, Math.max(2, Math.min(h - 2, y))) : ctx.moveTo(x, y);
        }
      } else {
        // idle: a slow, low sine so the panel never looks dead
        const amp = this.opts.reducedMotion ? 0 : 3;
        for (let x = 0; x <= w; x += 4) {
          const y = h / 2 + Math.sin(x / 26 + this.t * 2) * amp * Math.sin((x / w) * Math.PI);
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
    }
  }

  return ScopeViewDraw;
});

/* ---- js/ui/scope-view.js ---- */
/**
 * ScopeView: the "Arena synth" panel's live oscilloscope (the real waveform from
 * the Synth's AnalyserNode), the stream of floating swara labels, and the FX
 * mode badge. Idle (flat, breathing line) until audio is unlocked.
 */
JB.module('pg.kineticXox.ScopeView', (JB) => {
  const palette = JB.require('pg.kineticXox.palette');
  const ScopeViewDraw = JB.require('pg.kineticXox.parts.ScopeViewDraw');

  class ScopeView extends ScopeViewDraw {
    static defaults = { synth: null, config: null, reducedMotion: false, maxChips: 18 };

    init() {
      const { qs } = JB.dom;
      this.synth = this.opts.synth;
      this.copy = this.opts.config.copy.fx;
      this.canvas = qs('canvas', this.el);
      this.ctx = this.canvas.getContext('2d');
      this.stream = qs('[data-swaras]', this.el);
      this.badge = qs('[data-fx]', this.el);
      this.colors = palette.read();
      this.buf = null;
      this.t = 0;
      this.mode = 'idle';
      this._resize();
      if (typeof ResizeObserver === 'function') this.observe(new ResizeObserver(() => this._resize())).observe(this.canvas);
      this.subscribe(JB.theme, 'change', () => { this.colors = palette.read(); });
      this.subscribe(this.synth, 'note', (n) => this.chip(n.swara, n.tone));
      this.subscribe(this.synth, 'phrase', () => { if (this.mode === 'idle' || this.mode === 'steady') this.setMode('steady'); });
      this.subscribe(this.synth, 'fx', (f) => this.fx(f));
      this.subscribe(this.synth, 'status', (s) => this.setMode(s === 'muted' ? 'muted' : s === 'online' ? 'steady' : 'idle'));
      this.every((dt) => this._draw(dt));
    }

    setMode(mode) {
      this.mode = mode;
      if (!this.badge) return;
      this.badge.textContent = this.copy[mode] || mode;
      this.badge.dataset.mode = mode;
      JB.dom.replay(this.badge, 'kx-tick');
      clearTimeout(this._revert);
      if (mode === 'hover' || mode === 'impact' || mode === 'win' || mode === 'draw') {
        this._revert = this.later(() => this.setMode(this.synth.muted ? 'muted' : 'steady'), 700);
      }
    }

    fx(f) {
      this.setMode(f.kind);
      this.chip(f.label, f.kind === 'hover' ? 'pink' : f.kind === 'impact' ? 'success' : 'accent', f.kind === 'impact' || f.kind === 'win');
      this.kick = 1;
    }

    /** A swara label flying across the scope. */
    chip(text, tone, strong) {
      if (!this.stream || this.opts.reducedMotion) return;
      while (this.stream.children.length >= this.opts.maxChips) this.stream.firstChild.remove();
      const el = JB.dom.h('span', { class: 'kx-swara ' + (tone || 'accent') + (strong ? ' strong' : '') }, text);
      el.style.top = (12 + Math.random() * 62).toFixed(0) + '%';
      el.addEventListener('animationend', () => el.remove(), { once: true });
      this.stream.appendChild(el);
    }
  }
  return ScopeView;
});

/* ---- js/ui/hud/readouts.js ---- */
/** Live numbers and announcements. */
JB.module('pg.kineticXox.parts.HudReadouts', (JB) => {
  const Component = JB.require('core.Component');

  class HudReadouts extends Component {
    /* ------------------------------------------------------------ scoreboard */
    scores(sb, pop) {
      ['X', 'O', 'draw'].forEach((k) => {
        const el = this.$.score[k];
        const v = String(sb[k]);
        if (el.textContent !== v) { el.textContent = v; if (pop) JB.dom.replay(el, 'kx-pop'); }
      });
      if (pop && this.$.score[pop]) {
        const side = this.$.score[pop].closest('[data-side]');
        if (side) JB.dom.replay(side, 'kx-flash');
      }
      this.$.round.textContent = String(sb.X + sb.O + sb.draw + 1);
    }

    audio(status) {
      this.$.audio.textContent = this.cfg.copy.audio[status] || status;
      this.$.audioDot.dataset.state = status;
    }

    announce(text) {
      const live = this.$.live;
      live.textContent = '';
      this.later(() => { live.textContent = text; }, 40);
    }

    _telemetry(dt) {
      this._acc += dt;
      if (this._acc < 0.25) return;
      this._acc = 0;
      const b = this.opts.board;
      if (!b) return;
      const st = b.stats();
      const pct = Math.min(100, Math.sqrt(st.energy) * 22);
      this.$.energy.style.setProperty('--v', pct.toFixed(1) + '%');
      this.$.fps.textContent = Math.round(st.fps) + ' fps';
    }
  }

  return HudReadouts;
});

/* ---- js/ui/hud.js ---- */
/**
 * Hud: every DOM readout around the arena: the status pill (turn / thinking /
 * result), the interaction gate, the scoreboard, the telemetry list and the
 * screen-reader announcer. Emits 'enter' (gate dismissed) and 'again' (new round).
 */
JB.module('pg.kineticXox.Hud', (JB) => {
  const HudReadouts = JB.require('pg.kineticXox.parts.HudReadouts');

  class Hud extends HudReadouts {
    static defaults = { config: null, board: null };

    init() {
      const { qs, qsa } = JB.dom;
      const r = this.el;
      this.cfg = this.opts.config;
      this.$ = {
        status: qs('#kx-status', r), statusMark: qs('#kx-status [data-mark]', r), statusText: qs('#kx-status [data-text]', r), again: qs('#kx-again', r),
        gate: qs('#kx-gate', r), enter: qs('#kx-enter', r), live: qs('#kx-live', r),
        score: { X: qs('[data-score="X"]', r), O: qs('[data-score="O"]', r), draw: qs('[data-score="draw"]', r) },
        label: { X: qs('[data-label="X"]', r), O: qs('[data-label="O"]', r) },
        sides: qsa('.kx-score [data-side]', r), round: qs('#kx-round', r), moves: qs('#kx-moves', r),
        audio: qs('#kx-audio', r), audioDot: qs('#kx-audio-dot', r), hz: qs('#kx-hz', r), energy: qs('#kx-energy', r), fps: qs('#kx-fps', r),
      };
      this.names = this.cfg.players.pvp;
      this.listen(this.$.gate, 'click', () => this.emit('enter'));
      this.listen(this.$.again, 'click', (e) => { e.stopPropagation(); this.emit('again'); });
      if (this.$.hz) this.$.hz.textContent = this.cfg.physics.hz + ' Hz';
      this._acc = 0;
      this.every((dt) => this._telemetry(dt));
    }

    /* ------------------------------------------------------------ gate */
    get gateOpen() { return !this.$.gate.classList.contains('is-hidden'); }
    hideGate() {
      if (!this.gateOpen) return false;
      this.$.gate.classList.add('is-hidden');
      this.$.gate.setAttribute('aria-hidden', 'true');
      this.$.gate.inert = true;
      return true;
    }

    /* ------------------------------------------------------------ status pill */
    setMode(mode) {
      this.names = this.cfg.players[mode] || this.cfg.players.pvp;
      this.$.label.X.textContent = this.names.X;
      this.$.label.O.textContent = this.names.O;
    }

    /** s: { turn, over, winner, thinking } */
    status(s) {
      const c = this.cfg.copy, el = this.$.status;
      let state = 'turn', mark = s.turn, text;
      if (s.over) {
        state = s.winner === 'draw' ? 'draw' : 'win';
        mark = s.winner === 'draw' ? '' : s.winner;
        text = s.winner === 'draw' ? c.draw : c.wins(this.names[s.winner]);
      } else if (s.thinking) {
        state = 'thinking';
        text = c.thinking;
      } else {
        text = c.toMove(this.names[s.turn], s.turn);
      }
      const changed = el.dataset.state !== state || this.$.statusText.textContent !== text;
      el.dataset.state = state;
      this.$.statusMark.dataset.mark = mark || '';
      this.$.statusMark.hidden = !mark;
      this.$.statusText.textContent = text;
      this.$.again.hidden = !s.over;
      this.$.sides.forEach((d) => d.classList.toggle('active', !s.over && d.dataset.side === s.turn));
      if (changed) JB.dom.replay(el, s.over ? 'kx-pop' : 'kx-tick');
    }

    moves(n) { this.$.moves.textContent = String(n); }
  }
  return Hud;
});

/* ---- js/main/play.js ---- */
/** Turns, moves and the computer player. */
JB.module('pg.kineticXox.main.play', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const R = NS.rules;
  Object.assign(app, { refresh, cancelAi, maybeAi, enter, play, newRound, undo });

  const level = app.level = () => cfg.levels.find((l) => l.id === app.prefs.level);
  const isAiTurn = () => app.prefs.mode === 'ai' && !app.game.over && app.game.turn === app.AI;
  const name = app.name = (mark) => cfg.players[app.prefs.mode][mark];

  function refresh() {
    app.hud.status({ turn: app.game.turn, over: app.game.over, winner: app.game.winner, thinking: app.thinking });
    app.hud.moves(app.game.moves);
    app.board.setTurn(app.game.turn, app.thinking || isAiTurn());
    app.el.undo.disabled = !app.game.moves || app.game.over || app.thinking;
  }

  function cancelAi() { clearTimeout(app.aiTimer); app.aiTimer = 0; app.thinking = false; }

  function maybeAi() {
    if (!isAiTurn()) return;
    app.thinking = true;
    refresh();
    app.aiTimer = setTimeout(() => {
      app.thinking = false;
      const i = NS.ai.chooseMove(app.game.board, app.AI, { blunder: level().blunder, rng: app.rand });
      if (!app.game.play(i)) refresh();
    }, app.reduced() ? cfg.motion.aiDelay / 2 : cfg.motion.aiDelay);
  }

  /** First gesture: dismiss the gate and unlock audio. Returns true if this call opened the arena. */
  function enter() {
    const opened = app.hud.hideGate();
    app.synth.unlock();
    app.hud.audio(app.synth.status);
    if (opened) app.board.canvas.focus({ preventScroll: true });
    return opened;
  }

  /* ---------- actions ---------- */
  function play(i) {
    enter();
    if (app.game.over) { newRound(); return; }
    if (i < 0) return;
    if (app.thinking || isAiTurn()) { app.board.deny(i); return; }
    if (!app.game.play(i)) {
      app.board.deny(i);
      app.synth.deny();
      app.hud.announce('That cell is taken: ' + R.describe(i));
    }
  }

  function newRound() {
    cancelAi();
    app.game.reset();
    app.board.clear();
    app.synth.impact();
    app.hud.announce('New round. ' + name(app.game.turn) + ' to move.');
    refresh();
    maybeAi();
  }

  function undo() {
    if (!app.game.moves || app.game.over) return;
    cancelAi();
    const steps = app.prefs.mode === 'ai' && app.game.last && app.game.last.mark === app.AI ? 2 : 1;
    app.game.undo(steps);
    if (isAiTurn()) app.game.undo(1);
    app.board.sync(app.game.board);
    app.hud.announce('Move undone. ' + name(app.game.turn) + ' to move.');
    refresh();
  }
});

/* ---- js/main/settings.js ---- */
/** Mode, level, sound and music. */
JB.module('pg.kineticXox.main.settings', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const { tracks } = NS.tracks;
  Object.assign(app, { setMode, setLevel, setMuted, setMusic, setTrack, setTempo });

  function setMode(mode, quiet) {
    if (!cfg.modes.some((m) => m.id === mode)) return;
    const changed = mode !== app.prefs.mode;
    app.prefs.mode = mode;
    app.store.set('mode', mode);
    app.modeSeg.set(mode);
    app.el.levelWrap.hidden = mode !== 'ai';
    if (mode === 'ai') app.levelSeg.place();
    app.hud.setMode(mode);
    app.hud.scores(app.scores[mode].toJSON());
    if (changed && !quiet) {
      app.cancelAi();
      app.game.reset();
      app.board.clear();
      JB.toast(mode === 'ai' ? 'vs AI · ' + app.level().label : '2 players · pass and play', { icon: mode === 'ai' ? 'fa-robot' : 'fa-user-group' });
    }
    app.refresh();
  }

  function setLevel(id, quiet) {
    if (!cfg.levels.some((l) => l.id === id)) return;
    app.prefs.level = id;
    app.store.set('level', id);
    app.levelSeg.set(id);
    if (!quiet) JB.toast('AI level: ' + app.level().label, { icon: 'fa-gauge-high' });
  }

  function setMuted(on) {
    app.prefs.muted = !!on;
    app.store.set('muted', app.prefs.muted);
    app.el.sound.checked = !app.prefs.muted;
    app.synth.setMuted(app.prefs.muted);
    app.hud.audio(app.synth.status);
  }

  function setMusic(on) {
    app.prefs.music = !!on;
    app.store.set('music', app.prefs.music);
    app.el.music.checked = app.prefs.music;
    app.synth.setMusic(app.prefs.music);
  }

  function setTrack(i) {
    app.prefs.track = ((i % tracks.length) + tracks.length) % tracks.length;
    app.store.set('track', app.prefs.track);
    app.el.track.value = String(app.prefs.track);
    app.synth.setTrack(app.prefs.track);
  }

  function setTempo(v) {
    app.prefs.tempo = app.synth.setTempo(v);
    app.store.set('tempo', app.prefs.tempo);
    app.el.tempo.value = String(app.prefs.tempo);
    app.el.tempoVal.textContent = app.prefs.tempo.toFixed(1) + '×';
    const { min, max } = cfg.audio.tempo;
    app.el.tempo.style.setProperty('--fill', (((app.prefs.tempo - min) / (max - min)) * 100).toFixed(1) + '%');
  }
});

/* ---- js/main/views.js ---- */
/** The game, its views and saved choices. */
JB.module('pg.kineticXox.main.views', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const { tracks, sfx } = NS.tracks;

  const store = app.store = new JB.core.Store(cfg.storeNs);
  const mq = app.mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = app.reduced = () => !!(mq && mq.matches);

  /* ---------- preferences (validated) ---------- */
  const pick = (v, list, fb) => (list.includes(v) ? v : fb);
  app.prefs = {
    mode: pick(store.get('mode', 'pvp'), cfg.modes.map((m) => m.id), 'pvp'),
    level: pick(store.get('level', 'unbeatable'), cfg.levels.map((l) => l.id), 'unbeatable'),
    muted: store.get('muted', false) === true,
    music: store.get('music', true) !== false,
    track: Math.max(0, Math.min(tracks.length - 1, parseInt(store.get('track', 0), 10) || 0)),
    tempo: JB.math.clamp(parseFloat(store.get('tempo', 1)) || 1, cfg.audio.tempo.min, cfg.audio.tempo.max),
  };
  app.scores = { pvp: new NS.Game.Scoreboard(store.get('scores.pvp')), ai: new NS.Game.Scoreboard(store.get('scores.ai')) };
  app.HUMAN = 'X';
  app.AI = 'O';

  /* ---------- modules ---------- */
  app.game = new NS.Game({ starter: 'X' });
  const board = app.board = new NS.BoardView(qs('#kx-stage'), { config: cfg, reducedMotion: reduced() }).mount();
  const synth = app.synth = new NS.Synth(null, { config: cfg, tracks, sfx }).mount();
  app.scope = new NS.ScopeView(qs('#kx-synth'), { synth, config: cfg, reducedMotion: reduced() }).mount();
  app.hud = new NS.Hud(qs('#main'), { config: cfg, board }).mount();
  app.modeSeg = new NS.Segmented(qs('#kx-mode')).mount();
  app.levelSeg = new NS.Segmented(qs('#kx-level')).mount();
  app.rand = JB.math.rng((Date.now() >>> 0) || 1);

  app.el = {
    undo: qs('#kx-undo'), next: qs('#kx-new'), resetScores: qs('#kx-reset-scores'),
    sound: qs('#kx-sound'), music: qs('#kx-music'), track: qs('#kx-track'), tempo: qs('#kx-tempo'), tempoVal: qs('#kx-tempo-val'),
    levelWrap: qs('#kx-level'),
  };

  /* ---------- state helpers ---------- */
  app.aiTimer = 0;
  app.thinking = false;
});

/* ---- js/main/game-events.js ---- */
/** What the board and the game report. */
JB.module('pg.kineticXox.main.gameEvents', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const R = NS.rules;

  /* ---------- game events -> views ---------- */
  app.game.on('move', (m) => {
    app.board.placed(m.index, m.mark);
    app.synth.impact();
    if (!app.game.over) app.hud.announce(app.name(m.mark) + ' placed ' + m.mark + ' at ' + R.describe(m.index) + '. ' + app.name(app.game.turn) + ' to move.');
    app.refresh();
    app.maybeAi();
  });

  app.game.on('end', (r) => {
    app.cancelAi();
    const sb = app.scores[app.prefs.mode];
    sb.record(r.winner);
    app.store.set('scores.' + app.prefs.mode, sb.toJSON());
    app.board.celebrate(r);
    app.hud.scores(sb.toJSON(), r.winner);
    const t = cfg.copy.toast;
    if (r.winner === 'draw') { app.synth.draw(); JB.toast(t.draw, { type: 'info', icon: 'fa-handshake' }); }
    else {
      app.synth.win();
      if (app.prefs.mode === 'pvp') JB.toast(t.pvpWin(r.winner), { type: 'success', icon: 'fa-trophy' });
      else if (r.winner === app.HUMAN) JB.toast(t.humanWin, { type: 'success', icon: 'fa-trophy' });
      else JB.toast(t.aiWin, { type: 'info', icon: 'fa-robot' });
    }
    app.hud.announce((r.winner === 'draw' ? 'Draw.' : app.name(r.winner) + ' wins.') + ' Press Enter or N for a new round.');
    app.refresh();
  });

  /* ---------- view events -> actions ---------- */
  app.board.on('press', (p) => app.play(p.index));
  app.board.on('gesture', () => { if (!app.hud.gateOpen) { app.synth.unlock(); app.hud.audio(app.synth.status); } });
  let lastWhoosh = 0;
  app.board.on('sweep', (s) => {
    const now = performance.now();
    if (s.speed > cfg.audio.hoverSpeed && now - lastWhoosh > cfg.audio.hoverThrottle) {
      lastWhoosh = now;
      app.synth.hover(s.speed, app.game.turn);
    }
  });
  app.hud.on('enter', app.enter);
  app.hud.on('again', app.newRound);
  app.synth.on('status', (s) => app.hud.audio(s));
});

/* ---- js/main/control-events.js ---- */
/** Buttons and switches. */
JB.module('pg.kineticXox.main.controlEvents', (JB) => (app) => {
  const sc = JB.shortcuts;

  app.modeSeg.on('change', (v) => app.setMode(v));
  app.levelSeg.on('change', (v) => app.setLevel(v));

  app.el.next.addEventListener('click', () => { app.enter(); app.newRound(); });
  app.el.undo.addEventListener('click', app.undo);
  app.el.resetScores.addEventListener('click', () => {
    app.scores[app.prefs.mode].reset();
    app.store.set('scores.' + app.prefs.mode, app.scores[app.prefs.mode].toJSON());
    app.hud.scores(app.scores[app.prefs.mode].toJSON());
    JB.toast('Scores reset', { icon: 'fa-eraser' });
  });
  app.el.sound.addEventListener('change', () => { app.enter(); app.setMuted(!app.el.sound.checked); });
  app.el.music.addEventListener('change', () => { app.enter(); app.setMusic(app.el.music.checked); });
  app.el.track.addEventListener('change', () => app.setTrack(parseInt(app.el.track.value, 10) || 0));
  app.el.tempo.addEventListener('input', () => app.setTempo(parseFloat(app.el.tempo.value)));

  JB.theme.onChange(() => { app.board.recolor(); });
  if (app.mq) {
    const onMotion = () => { app.board.setReducedMotion(app.reduced()); app.scope.opts.reducedMotion = app.reduced(); };
    if (app.mq.addEventListener) app.mq.addEventListener('change', onMotion); else if (app.mq.addListener) app.mq.addListener(onMotion);
  }
  app.boardKeysOk = () => { const a = document.activeElement; return !a || a === document.body || a === app.board.canvas || a.id === 'kx-stage'; };
  const keyPlay = app.keyPlay = (i) => { app.board.setFocus(i); app.play(i); };
  // JB.dom.isTyping() treats any focused <input> as typing, which would swallow M / N / 1-9 right after
  // clicking a switch. Letter and digit keys therefore opt in to inputs and stand down only for real text entry.
  const TEXTY = /^(text|search|email|url|tel|password|number|date|time|datetime-local|month|week)$/;
  const notTextEntry = () => { const a = document.activeElement; if (!a) return true; if (a.isContentEditable || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') return false; return a.tagName !== 'INPUT' || !TEXTY.test(a.type); };
  const key = app.key = (def) => sc.register(Object.assign({ allowInInputs: true, when: notTextEntry }, def));
  key({ key: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], label: 'Place a mark in cell 1–9 (reading order)', run: (e) => keyPlay(parseInt(e.key, 10) - 1) });
  [['arrowup', 'up'], ['arrowdown', 'down'], ['arrowleft', 'left'], ['arrowright', 'right']].forEach(([k, dir], n) => {
    sc.register({ key: k, label: 'Move the focus cell', hidden: n > 0, run: () => { if (document.activeElement !== app.board.canvas) app.board.canvas.focus({ preventScroll: true }); app.board.moveFocus(dir); } });
  });
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts. */
JB.module('pg.kineticXox.main.shortcuts', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const cfg = NS.config;
  const { tracks } = NS.tracks;
  const sc = JB.shortcuts;

  sc.register({ key: ['enter', 'space'], label: 'Place a mark at the focus cell', when: app.boardKeysOk, run: () => { if (app.hud.gateOpen) { app.enter(); return; } app.keyPlay(app.board.focusCell); } });
  app.key({ key: 'n', label: 'New round', run: () => { app.enter(); app.newRound(); } });
  app.key({ key: 'u', label: 'Undo last move', run: app.undo });
  app.key({ key: 'g', label: 'Switch game mode (2 players / vs AI)', run: () => app.setMode(app.prefs.mode === 'ai' ? 'pvp' : 'ai') });
  app.key({ key: 'l', label: 'Cycle AI level', run: () => { const ids = cfg.levels.map((l) => l.id); app.setLevel(ids[(ids.indexOf(app.prefs.level) + 1) % ids.length]); } });
  app.key({ key: 'm', label: 'Mute / unmute sound', run: () => { app.enter(); app.setMuted(!app.prefs.muted); JB.toast(app.prefs.muted ? 'Sound off' : 'Sound on', { icon: app.prefs.muted ? 'fa-volume-xmark' : 'fa-volume-high' }); } });
  app.key({ key: 'b', label: 'Background music on / off', run: () => { app.enter(); app.setMusic(!app.prefs.music); } });
  app.key({ key: 't', label: 'Next music theme', run: () => { app.setTrack(app.prefs.track + 1); JB.toast('Theme: ' + tracks[app.prefs.track].name, { icon: 'fa-music' }); } });
});

/* ---- js/main/start.js ---- */
/** Saved choices and the first picture. */
JB.module('pg.kineticXox.main.start', (JB) => (app) => {
  const NS = JB.pg.kineticXox;
  const { tracks } = NS.tracks;

  /* ---------- boot ---------- */
  app.el.track.innerHTML = tracks.map((t, i) => '<option value="' + i + '">' + JB.dom.esc(t.name) + '</option>').join('');
  app.el.sound.checked = !app.prefs.muted;
  app.el.music.checked = app.prefs.music;
  app.synth.setMuted(app.prefs.muted);
  app.synth.setMusic(app.prefs.music);
  app.setTrack(app.prefs.track);
  app.setTempo(app.prefs.tempo);
  app.setLevel(app.prefs.level, true);
  app.setMode(app.prefs.mode, true);
  app.hud.audio(app.synth.status);
  app.refresh();

  NS.app = { game: app.game, board: app.board, synth: app.synth, scope: app.scope, hud: app.hud, store: app.store, prefs: app.prefs, scores: app.scores, play: app.play, newRound: app.newRound, undo: app.undo, setMode: app.setMode, setLevel: app.setLevel, setMuted: app.setMuted, setMusic: app.setMusic, setTrack: app.setTrack, setTempo: app.setTempo, enter: app.enter };
});

/* ---- js/main.js ---- */
/**
 * Kinetic XOX composition root: wires the pure Game + AI to the views
 * (BoardView, Synth, ScopeView, Hud, Segmented), persists preferences and
 * registers keyboard shortcuts. No game logic and no drawing lives here.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.kineticXox;
  [main.play, main.settings, main.views, main.gameEvents, main.controlEvents, main.shortcuts, main.start].forEach((install) => install(app));
});
