/**
 * Kinetic XOX: every tunable constant and every piece of copy lives here.
 * Physics values are in grid units (1 = one cell) and seconds, so the feel is
 * identical on any screen size and frame rate. The original per-frame values
 * (spring 0.12, friction 0.94, push 12px at a 160px radius on a ~184px cell,
 * 60 fps) were converted to these continuous equivalents.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.kineticXox.config', function () {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
