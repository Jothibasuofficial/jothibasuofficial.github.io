# MongoQuery Architect

An explain-plan tree mapper for MongoDB. Pick an example (or type your own query), and the playground
draws the execution plan as a D3 tree, checks it against the "golden rule" (`nReturned ≈ keysExamined ≈ docsExamined`),
reviews it like a senior engineer and recommends an index using the **ESR rule** (Equality, Sort, Range).
Create the index and the tree morphs into the new plan, with before/after deltas.

Everything runs in the browser from a deterministic model. It is a **simulation**: plans come from a small cost-based
planner over sample collection statistics, not from a live server.

## What it teaches

- **COLLSCAN vs IXSCAN**: why a collection scan's cost grows with the collection, an index scan's with the matching range.
- **FETCH and covered queries**: when MongoDB must load documents and how projecting only indexed fields (and excluding `_id`) removes the FETCH stage.
- **Blocking SORT**: why an in-memory sort holds results back, the 100 MB limit (32 MB before 4.4) and how an index provides order.
- **LIMIT and streaming**: stages pull documents one at a time, so a LIMIT above non-blocking stages lets the scan stop early; a blocking SORT or `$group` cannot.
- **ESR compound indexes**: field order matters. The compound example's `{ category, price, rating }` index cannot provide the `rating` sort because the `price` range comes first; `{ category: 1, rating: -1, price: 1 }` can.
- **`$lookup` cost**: every input document runs a query on the joined collection; without an index on `foreignField` each one is a collection scan.

## Features

| Area | What you can do |
|---|---|
| Examples | 6 chips (keys 1–6): Index scan, Collection scan, Aggregation sort, `$lookup` join, Compound index, Covered query. Deep link with `?preset=<id>`; the last example is remembered. |
| 1. Query | Syntax-highlighted, line-numbered editor; read-only by default (tooltip explains), Edit switch (E) for live re-planning while typing, inline parse errors with line/column, Analyze flow button (R, mod+Enter). |
| 2. Golden rule check | Grade A–F and speed rating, total steps / speed rating / index used, tweened Returned / Keys / Docs examined with before/after deltas, efficiency donut, examined-vs-returned log bars, in-memory sort meter (vs 100 MB), senior dev review, run history log. |
| 3. Execution flow map | D3 tree (data flows bottom up): keyed transitions (stages grow in leaf-to-root, links draw, survivors glide), link width and moving particles scaled by documents passed up, per-link counts, risk pulses on COLLSCAN / SORT, hover / focus tooltip, click or Enter to explain, arrow-key navigation, pan / zoom (wheel, drag, buttons, + / - / 0), legend hover / click highlights a stage family, `$lookup` inner side drawn as a dashed branch. |
| 4. Code review explanation | For the selected stage: rows sent up, rows / keys looked at, index, key pattern, direction, sort pattern, memory, join details, plus "what this step does", "is it safe?", "what should you do?". |
| Indexes & advice | Index list per touched collection with switches to drop / re-create (`_id_` is locked), "in use" marker, ESR / ERS recommendation with E/S/R chips, `createIndex` command, projected gain, Create index (I), copy command, Reset indexes (X). |
| Explain JSON | Copies a MongoDB-shaped `explain("executionStats")` document (flagged `simulated: true`) (C). |

## Keyboard shortcuts

Press `?` for the sheet. Reserved shared keys (`?`, `[`, `]`, `Shift+D`) are not used.

| Key | Action |
|---|---|
| `1` – `6` | Load example 1–6 |
| `R` | Analyze flow (re-run the planner) |
| `Ctrl/⌘ + Enter` | Analyze while editing |
| `E` | Toggle edit mode |
| `Esc` | Leave the editor / close the explanation |
| `I` | Create the recommended index |
| `X` | Reset indexes to the example |
| `C` | Copy explain() JSON |
| `+` / `=`, `-`, `0` | Zoom in, zoom out, fit the plan |
| `G` | Focus the plan root |
| `↑ ↓ ← →`, `Enter` | (on a focused stage) walk the tree, open the explanation |

## Architecture

```
mongo-architect/
├── index.html               markup only (shared header via #jb-chrome)
├── css/mongo-architect.css  stage tones + layout unique to this page (tokens only)
├── js/data/                 stages.js (tones, icons, review copy) · presets.js (sample collections, examples) · copy.js
├── js/core/                 pure, DOM-free, deterministic
│   ├── literal.js           tokenizer + mongo-shell literal parser (also drives highlighting)
│   ├── query-parser.js      find / aggregate chains -> normalised query (aggregation prefix pushed down)
│   ├── cost.js              cost rates, latency estimate, golden ratio, grade, formatting
│   ├── planner.js           candidate plans, demand-driven cardinalities, winning plan, explain JSON
│   ├── advisor.js           ESR advice verified by the planner, review findings
│   └── architect.js         engine (extends JB.core.Emitter): presets, text, indexes; emits preset/result/error/indexes
├── js/ui/                   Component subclasses: PresetBar, QueryEditor, PlanTree, StageDetail, IndexPanel, MetricsPanel, charts, tween
├── js/main.js               composition root: wiring, toasts, clipboard, shortcuts, persistence
└── tests/                   mongo-architect.test.js (node:test) · mongo-architect.e2e.mjs
```

Third-party: D3 7.8.5 (cdnjs, pinned with SRI). Chart.js was replaced by two small D3/SVG charts.

### Simulation model (and its simplifications)

- Each sample collection has a document count, average document size and a per-field selectivity; unknown fields use defaults (`planner.DEFAULT_SEL`).
- Candidates: COLLSCAN plus every enabled index whose first field has a predicate or that can provide the sort. Index bounds stop at the first range field; later index fields still filter keys before FETCH.
- The winner is the cheapest estimate. Real MongoDB races candidates in a short trial and caches the winner; batching between the find layer and the aggregation pipeline, multikey indexes and `$or` index unions are not modelled (`$or` is treated as a residual filter and noted in the review).
- Times are estimates from fixed per-key / per-document rates, intended to rank plans and show orders of magnitude.

## Testing

```bash
cd experiments
node --test mongo-architect/tests/                    # unit: parser, planner, advisor, engine, cost
node tests/e2e/run.mjs mongo-architect --shots        # smoke + this playground's e2e spec, screenshots in tests/e2e/artifacts/
```
