# JS-Visualizer Pro (`js-visualize`)

Step through real JavaScript one tick at a time and watch the runtime: the **call stack**, **scopes and heap**, **Web API timers**, the **microtask** and **macrotask** queues and the **event loop**, with a plain-language narration of every step in **English or Tamil**.

## What it teaches

- Execution contexts: every call pushes a frame, every return pops one (LIFO); recursion depth is limited.
- Hoisting, `let`/`const` temporal dead zone, block scope, closures, and the per-iteration binding that makes `for (let …)` + `setTimeout` print `0, 1, 2` while `var` prints `3, 3, 3`.
- Primitives live inline; arrays, objects, functions and promises live in the heap and variables hold references (`#id`).
- The HTML event loop: run the script, then drain **all** microtasks, then take **one** macrotask, then drain microtasks again; timers wait in Web APIs until a virtual clock reaches their delay.
- Promises as specified: `.then` on a settled promise still queues a microtask; rejections skip `.then` handlers until a `.catch`; `finally`; resolving with another promise costs extra ticks; unhandled rejections are reported.
- `async`/`await`: the function runs synchronously until the first `await`, its frame leaves the stack, and it resumes in a later microtask.

## Features

| Area | Details |
|---|---|
| Examples | 9 presets (the 4 originals: primitives, loops, arrays, event loop; plus call stack, async/await, closures in loops, task vs microtask ordering, promise errors). Restore button resets edits. |
| Editor | Zero-dependency editor: syntax highlighting (same lexer as the interpreter), line numbers (click to select a line), animated current-line band (tinted by phase), error line, Tab / Shift+Tab indent, auto-indent on Enter, Esc to leave. Edits are saved and mark the trace "Edited". |
| Visualize | Opens a mode dialog: **Automated walkthrough** (plays with narration) or **Manual inspection** (step yourself). Cancel / Esc / backdrop close it. |
| Transport | First, Back, Play/Pause, Next, Last, step counter, timeline scrubber, speed 0.5× / 1× / 2× / 4×, "Auto run" badge. |
| Narration | One sentence per step explaining what just happened, with the event-loop phase chip. English and Tamil. |
| Call stack | Frames slide in/out, top frame emphasised, tags for global / macrotask / microtask / built-in, current line per frame. |
| Memory | Local / Block / Closure / Global scopes (as in DevTools), TDZ markers, value pop on change; heap cards for arrays, objects, functions, promises (state + result). Hover / focus / click a `#id` chip to highlight its heap object. |
| Event loop | Web APIs with per-timer progress meters, an SVG wheel whose needle turns to the phase being served (stack, micro, macro, timers), microtask and macrotask queues with "next" marker, virtual clock and run counters, all tweened. |
| Console | Output at the current step (appears forward, disappears backward), warn/error styling, uncaught errors, syntax errors with line:col. |
| Safety | Code never runs on the page: a sandboxed interpreter with no DOM access, a 2,500-step budget (infinite loops stop with an explanation), a call-depth limit, and a seeded `Math.random` / virtual `Date.now` so runs are reproducible. |
| Persistence | Example, edited code, language and speed are remembered (`localStorage`, key prefix `jb.js-visualize:`). |

Supported language subset: `let`/`const`/`var`, functions, arrows, async functions, `await`, closures, `this` and `new` with constructor functions, objects (incl. methods, computed keys, spread), arrays (incl. spread), template literals, optional chaining, `if`, `for`, `for…of`, `for…in`, `while`, `do…while`, `break`/`continue`, `try`/`catch`/`finally`, `throw`; built-ins `console`, `setTimeout`/`setInterval`/`clear*`, `queueMicrotask`, `Promise` (+ `resolve`, `reject`, `all`, `race`, `allSettled`), `Math`, `JSON`, `Object.keys/values/entries/assign`, `Array.isArray/from/of`, common array and string methods, `Error` types. Classes, destructuring, generators, `switch`, regex and modules report a clear "not supported" SyntaxError instead of misbehaving. Code is treated as strict mode.

## Keyboard shortcuts

Press `?` for the live list. (`?`, `[`, `]`, `Shift+D` belong to the shared shell.)

| Key | Action |
|---|---|
| `Ctrl/⌘ + Enter` | Visualize (opens the mode dialog; inside the dialog starts the walkthrough). Works while editing. |
| `A` / `M` | Trace and play automatically / trace for manual stepping |
| `Space` | Play / pause |
| `→` or `N`, `←` or `B` | Next / previous step |
| `Home` / `End` | First / last step |
| `S` | Cycle playback speed |
| `L` | Switch language (English / தமிழ்) |
| `E` | Focus the editor (`Esc` leaves it) |
| `1` to `9` | Load example N |
| `Esc` | Pause the walkthrough; closes the dialog |

## Architecture

```
js-visualize/
├── index.html                 markup only (shared header via #jb-chrome)
├── css/*.css                  playground-only styles, tokens only
├── js/data/presets.js         examples + their expected output
├── js/data/i18n.js            UI copy + narration templates (en, ta)
├── js/core/lexer.js           tokenizer (strict for parsing, tolerant for highlighting)
├── js/core/parser.js          recursive-descent parser -> AST with line/offset positions
├── js/core/values.js          runtime value types, coercions, console/inspect printers
├── js/core/interpreter.js     generator-based interpreter + promises + timers + event loop -> timeline of snapshots (Emitter)
├── js/core/narrator.js        step -> sentence (template variant selection)
├── js/core/session.js         Session (timeline cursor) + AutoPlayer (injected scheduler), both Emitters
├── js/core/highlight.js       source -> highlighted HTML
├── js/ui/*.js                 Component subclasses: CodeEditor, KeyedList (animated keyed rendering),
│                              Transport, Segmented, StackView, MemoryView, EventLoopView, ConsoleView,
│                              NarrationView, ModeDialog, Translator, tween helper
├── js/main.js                 composition root: wiring, persistence, shortcuts
└── tests/                     unit (node:test) + e2e spec
```

The interpreter runs the whole program up front and records an immutable snapshot per step, so Back/Next/scrubbing are just cursor moves. Views are pure functions of a snapshot; `KeyedList` diffs by id so entering, leaving and changed items animate in both directions. All colours (including the SVG wheel) are `var(--jb-*)` tokens, so themes switch instantly. Motion respects `prefers-reduced-motion` (lists skip enter/leave animation, tweens jump, the wheel stops spinning).

The previous version used Monaco (cdnjs) and Tailwind CDN; both are gone. The editor needs only highlighting, line numbers and a moving line marker, which a 200-line component provides with no CDN, working offline, on `file://` and on phones.

## Testing

```bash
cd experiments
node tools/test-unit.mjs js-visualize              # unit: lexer, parser, interpreter semantics, event-loop ordering, narrator, highlighter, session, player
node tests/e2e/run.mjs js-visualize --shots        # smoke + tests/js-visualize.e2e.mjs, screenshots in tests/e2e/artifacts/
```
