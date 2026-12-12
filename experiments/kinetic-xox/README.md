# Kinetic XOX Arena

`experiments/kinetic-xox/` · id `kinetic-xox` · namespace `JB.pg.kineticXox`

An interaction study disguised as tic-tac-toe. The board is a 4 × 4 spring lattice
that warps away from your cursor and snaps back. Marks are drawn stroke by stroke,
a win sweeps a neon line across the board with a confetti burst, and a custom Web
Audio synth plays generative background music plus cursor, impact and win effects.

## What it shows

- **Spring physics.** Damped springs (semi-implicit Euler, fixed 120 Hz sub-steps) in
  grid units, so the feel is the same at any screen size or frame rate.
- **Procedural vector drawing.** X arms are anchored to the warped cell corners, so they
  bend with the grid. O is an arc drawn from 12 o'clock. Rows and columns are Catmull-Rom
  splines through the lattice points.
- **Game AI.** Exhaustive minimax with a transposition table (under 6,000 positions).
  The levels are made beatable by a "blunder" probability.
- **Web Audio.** Oscillator → biquad low-pass → gain voices, drones, and a lookahead
  scheduler running on the audio clock, with an `AnalyserNode` feeding a live oscilloscope.

## Features

| Area | Details |
|---|---|
| Modes | **2 players** (pass and play, X always opens) · **vs AI** (you are X): Casual, Sharp, Unbeatable |
| Board | Click or tap a cell. After a result, clicking anywhere on the board starts the next round. Occupied cells flash red and buzz. |
| Feedback | Hover ghost of the next mark, mark-draw animation with spring pop, impact shockwave through the lattice, screen shake, RGB-split lattice on fast cursor moves, motion trail, win-line sweep with confetti, losing marks fade |
| HUD | Status pill (turn / "AI is thinking…" / result + Next round), per-mode scoreboard with popping counters, round and move counters, toasts for results |
| Audio | Interaction gate ("Kinetic Arena"). Audio starts only after a gesture. Sound (master mute) and Music switches, 4 themes (Raga of Revenge, Hero Whistle, Arena Anthem, Dark Pulse), tempo 0.5–2×, oscilloscope with floating swara labels and an FX badge (Steady BGM / FX hover / FX impact / FX fanfare) |
| Telemetry | Core engine, audio sync (Waiting / Online / Muted), physics rate, render loop fps, live grid-energy meter |
| Persistence | `JB.core.Store('jb.kinetic-xox')`: mode, AI level, muted, music, track, tempo, scores per mode |
| Accessibility | Focusable board (`role="application"`) with a visible animated focus cell, `aria-live` move announcements, real buttons and labels, `prefers-reduced-motion`: calmer, near-critically damped physics, no shake/trail/RGB split/confetti, instant strokes |
| Theming | Canvas colours come from tokens (`--jb-pink` X, `--jb-blue` O, `--jb-text`, …) and are re-read on `JB.theme.onChange` |

## Keyboard shortcuts

Registered through `JB.shortcuts`, so they also appear in the `?` sheet.

| Key | Action |
|---|---|
| `1`–`9` | Place a mark in that cell (reading order: 1 = top-left, 9 = bottom-right) |
| `←` `↑` `→` `↓` | Move the focus cell (wraps around the edges, and focuses the board) |
| `Enter` / `Space` | Place a mark at the focus cell, or start the next round after a result (only while the board or page has focus, so buttons keep their native keys) |
| `N` | New round |
| `U` | Undo (in vs AI mode it takes back your move and the AI's reply) |
| `G` | Switch game mode (2 players ↔ vs AI) |
| `L` | Cycle AI level |
| `M` | Mute / unmute |
| `B` | Background music on / off |
| `T` | Next music theme |

Shared keys (`?`, `[`, `]`, `Shift+D`) are left to the chrome. Letter and digit keys still
work when a switch or slider has focus, and stand down in text fields and selects.

## Architecture

```
kinetic-xox/
├── index.html              markup only (<body data-playground="kinetic-xox">, #jb-chrome slot)
├── css/kinetic-xox.css     stage, status pill, gate, scoreboard, scope, telemetry; tokens only
├── js/data/config.js       physics, motion, audio and AI constants; modes, levels, all copy
├── js/data/tracks.js       note table, the four tracks (phrases + swaras + voice), SFX recipes
├── js/core/rules.js        board helpers, the 8 win lines, evaluate(), focus movement
├── js/core/ai.js           memoised minimax: value / scoreMoves / bestMoves / chooseMove
├── js/core/game.js         Game (Emitter: move, end, undo, reset, change) + Scoreboard
├── js/core/spring-grid.js  SpringGrid: lattice physics, pointer force, impulses, hit testing
├── js/core/particles.js    Burst: deterministic confetti particles
├── js/core/sequencer.js    Sequencer: track → timed note and drone events (clock-free)
├── js/ui/palette.js        reads design tokens for the canvases, rgba() helper
├── js/ui/segmented.js      Segmented (Component): .jb-seg with a sliding thumb
├── js/ui/board-view.js     BoardView (Component): canvas renderer + pointer input
├── js/ui/synth.js          Synth (Component): Web Audio graph, scheduler, SFX
├── js/ui/scope-view.js     ScopeView (Component): oscilloscope, swara stream, FX badge
├── js/ui/hud.js            Hud (Component): status pill, gate, scoreboard, telemetry, announcer
├── js/main.js              composition root: wiring, persistence, shortcuts
└── tests/
    ├── kinetic-xox.test.js   node:test for data/ + core/
    └── kinetic-xox.e2e.mjs   headless Chrome spec (real canvas clicks)
```

Core never touches the DOM. `Game` emits and the views subscribe, and `BoardView` reports input
(`press`, `sweep`, `gesture`) without knowing the rules. `JB.pg.kineticXox.app` exposes the
live instances for debugging and e2e.

## Testing

From `experiments/`:

```bash
node --test kinetic-xox/tests/                  # unit: win lines, AI never loses, physics settles, sequencer…
node tests/e2e/run.mjs kinetic-xox --shots      # smoke + spec, screenshots in tests/e2e/artifacts/
```

The e2e spec plays full games through pointer events at the canvas cell centres. It also covers
the gate and audio unlock, hover warp, win, draw, rejected moves, keyboard play and undo, the
AI mode, the sound, music, theme and tempo controls with persistence across a reload, per-mode
scores and their reset, theme-driven canvas colours, and reduced motion.
