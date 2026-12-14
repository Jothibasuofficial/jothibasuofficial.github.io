# MERN Lifecycle Map

Follow one HTTP request end to end through a MERN stack: a React state change, the HTTPS hop, Express middleware, a MongoDB write or index seek, and the response back to a re-rendered UI. Every hop can be played, paused, stepped, scrubbed and inspected.

## What it teaches

| Scenario | Request | What you see |
|---|---|---|
| **Register** (default) | `POST /api/auth/register` | Controlled inputs → `onSubmit` → TLS → `express.json()` → bcrypt hash → `insert` → WiredTiger write (unique index) → `201 Created` (hash left out) → success re-render |
| **Load profile** | `GET /api/users/me` | JWT in the `Authorization` header → `requireAuth` middleware → `findById().select().lean()` → `_id` fast path (IDHACK / EXPRESS_IXSCAN) → `200` → batched re-render of the profile card |
| **Duplicate (409)** | `POST /api/auth/register` | Unique `email` index refuses the insert (`E11000`) → `MongoServerError` → handler maps to `409 Conflict` → Axios rejects → inline error |

Each step carries teaching copy, the source lines it executes, a log line and the payload at that moment (React state, HTTP request, BSON command, stored document, response). Secrets are masked in the inspector.

## Features

- SVG map of four tiers (React client mock, HTTPS/TLS tunnel, Express pipeline rows, MongoDB collection) with separate request and response lanes.
- A packet travels each hop with in-out easing, drawing its trail; the handling tier lights up and the sender is outlined; visited tiers stay tinted.
- Typewriter form input with caret, button press and busy spinner, success overlay, profile skeleton/card, inline error.
- Express rows light up per middleware stage; DB documents pop in on insert, flash on index seek, turn red on conflict; floating server log lines.
- Transport: Run / Pause / Resume / Replay, step back/forward, restart, timeline scrubber with step ticks, speed 0.5×–4×, "pause each step" narration mode.
- Clickable step list (jump to any step), clickable/focusable map nodes (jump to the tier's first step) with tooltips.
- Panels: active source with highlighted lines, live logs (derived from time, so scrubbing back removes them), insight, JSON payload, HUD with status, request line and status code.
- Scenario chips, `?scenario=<id>` deep links, preferences persisted (`jb.mern-lifecycle-map:*`).
- Light/dark via shared tokens; the packet gradient is re-read on `JB.theme.onChange`.
- `prefers-reduced-motion`: no in-between frames (each step shows its settled result), no transient flourishes.
- Mobile: a 2×2 map layout below 640px stage width; panels stack; no horizontal overflow.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Run / pause / replay |
| `→` / `←` | Step forward / back |
| `Home` / `End` | Jump to standby / the end |
| `R` | Restart |
| `S` | Cycle speed (0.5×, 1×, 2×, 4×) |
| `P` | Toggle "pause each step" |
| `1` `2` `3` | Register / Load profile / Duplicate |
| `Enter` on a map node | Jump to that tier's first step |

Plus the shared `?`, `[`, `]`, `Shift+D`.

## Architecture

```
js/data/nodes.js       tiers, links, Express rows, step kinds, wide + tall layouts
js/data/scenarios.js   the three scenarios (steps, code, copy, payloads)
js/data/copy.js        standby / completion copy, boot logs, speeds
js/core/timeline.js    cumulative step times, index/boundary maths
js/core/world.js       worldAt(scenario, t): pure reducer from time to everything shown
js/core/geometry.js    lanes between node boxes, point along a lane, pill sizes
js/core/format.js      escaped JSON / JS highlighting, clocks
js/core/lifecycle.js   Lifecycle extends JB.core.Emitter: play/pause/advance/seek/step/speed
js/ui/map-view.js      MapView (SVG, tooltips, effects)
js/ui/panels.js        CodePanel, LogPanel, InsightPanel, PayloadPanel, Hud, ScenarioPicker
js/ui/step-list.js     StepList
js/ui/transport.js     Transport
js/main.js             composition root: engine ↔ views, ticker, store, URL, shortcuts
```

The engine never reads the clock: `advance(ms)` is fed real elapsed time from the shared ticker (capped at 1s per frame), so tests drive it deterministically. Every view repaints from `worldAt(t)`, so playback, stepping and scrubbing always agree. No third-party libraries (D3 was dropped: the SVG is small and hand-built).

Local workarounds: the page opts out of the shared ambient background (`data-ambient="off"`) because its blurred, always-animating orbs force expensive full repaints behind a continuously animating map; and `[data-tip]::after` tooltips are hidden on touch / ≤820px because they widened the mobile layout viewport.

## Tests

```bash
cd experiments
node --test mern-lifecycle-map/tests/                     # data + core unit tests
node tests/e2e/run.mjs mern-lifecycle-map --shots         # smoke + tests/mern-lifecycle-map.e2e.mjs
```
