# Interactive Playgrounds

Static, zero-runtime-dependency playgrounds at `jothibasuofficial.github.io/experiments/`.
Everything runs in the browser, on GitHub Pages and from `file://`. Node is only used to build bundles and run tests.

```bash
cd experiments
npm run build      # regenerate shared/dist/* and the generated regions of index.html
npm test           # freshness check + unit tests + headless-Chrome e2e (no npm install needed)
npm run test:e2e -- osi-model --shots   # one playground, saving screenshots to tests/e2e/artifacts/
npm run serve      # http://localhost:8080/experiments/
```

## Architecture

```
assets/js/playgrounds.js      SINGLE SOURCE OF TRUTH: every playground's name, path, category, icon, colour, summary, tags
experiments/
├── index.html                catalogue page; cards/filters/stats/JSON-LD are GENERATED from the catalogue (gen:* regions)
├── home/                     catalogue page code: core/ (pure state, fuzzy search) · ui/ (components) · main.js · tests/
├── shared/                   the design system + runtime every page uses
│   ├── css/                  tokens → base → components → motion → playground   (source)
│   ├── js/                   core/ · data/ · services/ · motion/ · layout/ · boot.js   (source)
│   ├── course/               the course kit: Sim base, drawings, animated stage, lesson player, routing, styles
│   └── dist/jb.css, jb.js    GENERATED bundles (one request each); never edit by hand
├── tools/build.mjs           bundler + catalogue generator (`--check` fails on drift)
├── tools/test-unit.mjs       collects every *.test.js (Node 20 has no --test globs)
├── tests/
│   ├── unit/                 node:test suites for shared modules + catalogue
│   └── e2e/                  cdp.mjs (zero-dep Chrome driver) + run.mjs (smoke for every playground + page specs)
├── os-portfolio/             the macOS view (own architecture, see its AGENTS.md); reads the catalogue for LABS
└── <playground>/             one folder per playground, structure below
```

### Layers and rules

| Layer | Lives in | May touch the DOM? | Tested by |
|---|---|---|---|
| **Data / config** | `<pg>/js/data/` | no | unit |
| **Core** (engine, state machine, maths) | `<pg>/js/core/` | **no**: pure, deterministic, emits events | unit (`node:test`) |
| **UI** (views, controllers) | `<pg>/js/ui/` | yes; extends `JB.core.Component` | e2e |
| **Composition root** | `<pg>/js/main.js` | wires core ↔ UI, registers shortcuts | e2e |

- **Single source of truth.** Catalogue data lives only in `assets/js/playgrounds.js`; design values only in `shared/css/tokens.css`; a playground's own constants only in its `js/data/`. Never copy them.
- **Decoupled.** Core never imports UI. Engines extend `JB.core.Emitter` and `emit('tick' | 'change' | …)`; views subscribe. Swapping the renderer (SVG ↔ canvas) never touches the engine.
- **Reuse before writing.** Buttons, chips, panels, inputs, sliders, switches, toasts, dialogs, badges, meters, logs and the header all exist in `shared/`. A playground stylesheet only adds what is unique to that simulation.
- **Inheritance where it earns its keep.** `Emitter → Component → Behavior → Magnetic/Reveal/…`; playground views extend `Component` to get tracked listeners, timers, observers and frame callbacks that are released in `destroy()`.
- **Accessible by default.** Real buttons and labels, visible focus, `aria-live` for changing readouts, keyboard shortcuts registered through `JB.shortcuts` (press `?` anywhere), and `prefers-reduced-motion` respected (shared CSS makes motion instant; heavy loops should pause).
- **No build at runtime, no Tailwind.** Classic `<script>` files (so `file://` works); third-party libraries only when a simulation needs them, pinned to an exact version.

### Module pattern (browser + Node, same file)

```js
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.Encapsulator', function (JB) {
    const Emitter = JB.require('core.Emitter');
    class Encapsulator extends Emitter { /* pure logic */ }
    return Encapsulator;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);   // lets node:test require() this file
})(globalThis.JB);
```

Playground namespaces are `JB.pg.<camelCaseId>.*` (for example `JB.pg.osiModel.layers`).

### A playground folder

```
<id>/
├── index.html        markup only: <body data-playground="<id>">, no inline styles or scripts beyond the theme boot
├── README.md         what it teaches, feature list, architecture, shortcuts, how to test
├── css/<id>.css      only what is unique to this playground; uses var(--jb-*) tokens
├── js/
│   ├── data/         constants, scenarios, copy
│   ├── core/         pure engine(s)
│   ├── ui/           Component subclasses
│   └── main.js       composition root
└── tests/
    ├── <id>.test.js  unit tests (node:test) for data/ + core/
    └── <id>.e2e.mjs  e2e spec driving every feature
```

Page skeleton (script order matters; everything is `defer`-free and at the end of `<body>`):

```html
<html lang="en" class="no-js"><head>
  … meta …
  <script>/* JB_THEME_BOOT */(function(){var t='light';try{t=localStorage.getItem('jb-portfolio-theme')||'light'}catch(e){}document.documentElement.classList.add(t==='dark'?'dark':'light')})();</script>
  <link rel="preload" href="../../assets/fonts/jakarta-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../assets/css/fonts-icons.css">
  <link rel="stylesheet" href="../shared/dist/jb.css">
  <link rel="stylesheet" href="css/<id>.css">
</head>
<body data-playground="<id>">
  <div id="jb-chrome"></div>                 <!-- shared header is rendered here from the catalogue -->
  <main class="jb-app fill" id="main"> … </main>
  <script src="../../assets/js/playgrounds.js"></script>
  <script src="../shared/dist/jb.js"></script>   <!-- boots theme, header, motion -->
  <script src="js/data/…"></script> <script src="js/core/…"></script> <script src="js/ui/…"></script>
  <script src="js/main.js"></script>
</body></html>
```

### Shared runtime cheat sheet

| Need | Use |
|---|---|
| Element helpers | `JB.dom.qs/qsa/h/esc/on/replay/isTyping/prefersReducedMotion` |
| Events | `class X extends JB.core.Emitter` → `on/once/off/emit` |
| UI lifecycle | `class V extends JB.core.Component` → `init()`, `listen()`, `every(dt => …)`, `later()`, `observe()`, `destroy()` |
| Animation loop | `JB.core.ticker.add((dt, now) => …)` (one shared rAF, pauses when hidden) |
| Maths | `JB.math.clamp/lerp/damp/spring/ease/rng(seed)/softmax/formatNumber/formatBytes` |
| Persistence | `new JB.core.Store('jb.<id>')` → `get/set/update` |
| Feedback | `JB.toast(msg, { type: 'success' | 'error' | 'info' })` |
| Shortcuts | `JB.shortcuts.register({ key: 'space', label: 'Play / pause', run })` (reserved: `?`, `[`, `]`, `shift+d`) |
| Share | a `<button data-share>` anywhere (the shared header has one); logic in `shared/js/services/share.js` |
| Theme | `JB.theme.get()/toggle()/onChange(fn)` (canvas renderers should re-read colours on change) |
| Declarative motion | `data-reveal`, `data-stagger`, `data-magnetic`, `data-spotlight`, `data-tilt`, `data-count-up`, `data-letters`, `data-ripple`; call `JB.motion.refresh(el)` after injecting markup |
| Tokens in canvas/SVG | `getComputedStyle(document.documentElement).getPropertyValue('--jb-accent')` |

## Adding a playground

1. Add an entry to `assets/js/playgrounds.js` (status `live`, `path: '<id>/index.html'`).
2. Create the folder from the structure above.
3. `npm run build && npm test`. The smoke suite automatically covers the new page; add `tests/<id>.e2e.mjs` for its features.

## Courses

`caching/` and `ai-agents/` are courses: a page of levels, then lessons with four steps (story, try, check, recap). They share `shared/course/`, so a new course is mostly content:

1. `js/data/lessons.js`: `LEVELS`, the lesson list and `WORDS`. Each lesson names its places (`nodes`, everyday and real), a `demo`, `modes`, `actions`, one question and a recap with `tips`.
2. `js/core/lab.js`: a class that extends `JB.course.Sim` with one rule for each lesson. A rule calls `sim.beat(caption, { move, carry, land, result })` and sets `sim.done` when the goal is met.
3. `js/ui/art.js`: extra drawings, added with `JB.course.art.add()`.
4. In `assets/js/playgrounds.js`, add `course: true` to the entry. The build puts the lesson list on its card, and the experiments page shows the visitor's progress. It reads `jb.<id>.course`, so use that as `key` below.
5. `js/main.js`: `JB.course.start({ key, name, title, intro, lessons, Sim, Live, hello })`. `Live` is optional and only needed for a lesson with `live: true`.

Test that every goal can be reached the right way and not the wrong way; `ai-agents/tests/ai-agents.test.js` is a good model.
