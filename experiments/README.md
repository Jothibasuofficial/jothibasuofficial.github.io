# Interactive Playgrounds

Static, zero-runtime-dependency playgrounds at `jothibasuofficial.github.io/experiments/`.
Everything runs in the browser, on GitHub Pages and from `file://`. Node is only used to build bundles and run tests.

```bash
cd experiments
npm run build      # regenerate every dist/ folder and the pages made from parts
npm test           # freshness check + unit tests + headless-Chrome e2e (no npm install needed)
npm run test:e2e -- osi-model --shots   # one playground, saving screenshots to tests/e2e/artifacts/
npm run serve      # http://localhost:8080/experiments/
```

## Architecture

```
assets/js/playgrounds/*.js    SINGLE SOURCE OF TRUTH: every playground's name, path, category, icon, colour, summary, tags
experiments/
├── index.html                GENERATED from home/html/ and the catalogue
├── home/                     catalogue page code: core/ (pure state, fuzzy search) · ui/ (components) · main/ · tests/
├── shared/                   the design system + runtime every page uses
│   ├── css/, js/             the source: tokens, components, motion · core, services, layout
│   ├── course/               the course kit: Sim base, drawings, animated stage, lesson player, routing, styles
│   └── dist/                 GENERATED jb.css and jb.js
├── tools/                    build.mjs (joins the parts, fills in the catalogue) · test-unit.mjs
├── tests/                    unit/ (shared modules, catalogue, build) · e2e/ (zero-dependency Chrome driver and runner)
├── os-portfolio/             the macOS view (own architecture, see its AGENTS.md)
└── <playground>/             one folder per playground, structure below
```

### Small files, few downloads

- **One file, one responsibility, under 100 lines.** A module that outgrows that keeps its public file (`core/interpreter.js`) and moves its parts to a folder of the same name (`core/interpreter/`). A class is split by responsibility into a short chain of base classes; code that parts share sits in `kit.js`.
- **`bundle.json` lists the parts** of each generated file, in load order. `npm run build` joins them, so a page still downloads one script and one stylesheet of its own.
- **Never edit a generated file** (`dist/`, or an `index.html` that has an `html/` folder beside it). Edit the part, build, and commit both.

### Layers and rules

| Layer | Lives in | May touch the DOM? | Tested by |
|---|---|---|---|
| **Data / config** | `<pg>/js/data/` | no | unit |
| **Core** (engine, state machine, maths) | `<pg>/js/core/` | **no**: pure, deterministic, emits events | unit (`node:test`) |
| **UI** (views, controllers) | `<pg>/js/ui/` | yes; extends `JB.core.Component` | e2e |
| **Composition root** | `<pg>/js/main.js` | wires core ↔ UI, registers shortcuts | e2e |

- **Single source of truth.** Catalogue data lives only in `assets/js/playgrounds/`; design values only in `shared/css/tokens/`; a playground's own constants only in its `js/data/`. Never copy them.
- **Decoupled.** Core never imports UI. Engines extend `JB.core.Emitter` and `emit('tick' | 'change' | …)`; views subscribe. Swapping the renderer (SVG ↔ canvas) never touches the engine.
- **Reuse before writing.** Buttons, chips, panels, inputs, sliders, switches, toasts, dialogs, badges, meters, logs and the header all exist in `shared/`. A playground stylesheet only adds what is unique to that simulation.
- **Inheritance where it earns its keep.** `Emitter → Component → Behavior → Magnetic/Reveal/…`; playground views extend `Component` to get tracked listeners, timers, observers and frame callbacks that are released in `destroy()`.
- **Accessible by default.** Real buttons and labels, visible focus, `aria-live` for changing readouts, keyboard shortcuts registered through `JB.shortcuts` (press `?` anywhere), and `prefers-reduced-motion` respected (shared CSS makes motion instant; heavy loops should pause).
- **No build at runtime, no Tailwind.** Generated files are committed as classic scripts (so `file://` works); third-party libraries only when a simulation needs them, pinned to an exact version.

### Module pattern

```js
/** What this module is for, in a line. */
JB.module('pg.osiModel.Encapsulator', (JB) => {
  const Emitter = JB.require('core.Emitter');
  class Encapsulator extends Emitter { /* pure logic */ }
  return Encapsulator;
});
```

Unit tests load the same files with `require('../../tests/helpers/jb').load('osi-model')`.
Playground namespaces are `JB.pg.<camelCaseId>.*` (for example `JB.pg.osiModel.layers`).

### A playground folder

```
<id>/
├── index.html        <body data-playground="<id>">; joined from html/ when it is a long page
├── bundle.json       the parts of dist/app.js, dist/app.css and index.html, in order
├── README.md         what it teaches, features, architecture, shortcuts, how to test
├── css/              only what is unique to this playground; uses var(--jb-*) tokens
├── js/data/          constants, scenarios, copy
├── js/core/          pure engine(s)
├── js/ui/            Component subclasses
├── js/main.js        composition root: installs the parts in js/main/ on one shared `app` object
└── tests/            <topic>.test.js (node:test) · <id>.e2e.mjs, with its parts in e2e/
```

The page skeleton and everything `shared/` offers: [docs/shared-runtime.md](docs/shared-runtime.md). Courses: [docs/courses.md](docs/courses.md).

## Adding a playground

1. Add an entry to a file in `assets/js/playgrounds/` (status `live`, `path: '<id>/'`, and `desktop: true` when a phone should first see the "better on a bigger screen" note).
2. Create the folder from the structure above, and list its files in `bundle.json`. Put `<!-- gen:seo --><!-- /gen:seo -->` in its `<head>`: search tags and the preview picture are made from step 1.
3. `npm run build && npm test`. The smoke suite automatically covers the new page; add `tests/<id>.e2e.mjs` for its features.
