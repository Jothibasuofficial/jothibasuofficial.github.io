# Stack vs Heap Arena

Step through real JavaScript and watch memory change: primitives sit in stack slots, objects live on the heap behind references, call frames are pushed and popped, and unreachable blocks are garbage-collected.

## What it teaches

- **Value vs reference:** `let b = a` copies a number, but only copies the *address* of an object.
- **Mutation through shared references:** `x.push(4)` is seen through every variable pointing at that array.
- **Reference equality:** `===` on objects compares addresses, not contents.
- **Call frames:** parameters and locals live in a frame that disappears on return; objects survive if a reference escapes.
- **Pass by sharing:** mutating a parameter changes the caller's object, reassigning it does not.
- **Garbage collection:** `null` drops a reference, not an object. Tracing (mark-and-sweep) GC reclaims anything unreachable from the roots, cycles included.
- **Accidental retention:** a surviving pointer into a dropped structure keeps that part alive.

The model is language-level: engines may box strings or large numbers on the heap, but primitives are immutable, so they behave exactly like copied values. Sizes and addresses use a rough, deterministic 64-bit model (`js/data/config.js`).

## Features

- 13 examples (the original 9 plus call frames, passing objects, loops and recursion), deep-linkable with `?preset=<id>`.
- A dependency-free code editor: syntax highlighting, line numbers, current-statement band, error band, Tab / Shift+Tab indent, auto-indent.
- Runs your own code. Each executed statement becomes one step, including statements inside functions, `if` blocks and loops.
- Stack column: frames (newest on top), slot addresses, values, a return-value chip.
- Heap: one card per object, array, Map, Set, Date or function, with its fields, address and size. Cards are draggable (or press Shift+Arrows on a focused card) and stay pinned until you tidy the layout.
- Animated pointer arrows from slots and fields to objects. Dead pointers from unreachable objects are dashed.
- Hover or focus shows a popover with the object's address, size, referrers and fields. Click selects it in the inspector.
- Auto GC (reclaim on the next step) or manual GC (garbage accumulates until **Run GC**). Scrubbing backwards is time travel.
- Plain-English analysis for every step: allocations, copies, mutations, comparisons, frame pushes and pops, unreachable and reclaimed blocks.
- Tweened stack, heap and garbage readouts, a heap meter, captured `console.log` output, a lesson per example.
- Autoplay with adjustable speed, a scrubber, and first / previous / next / last controls.
- Code, example, speed and GC mode persist locally.

## Keyboard shortcuts

| Key | Action |
|---|---|
| Ctrl / ⌘ + Enter | Visualize memory (works inside the editor) |
| → or N / ← or P | Next / previous step |
| Home / End | First / last step |
| Space | Play / pause autoplay |
| G | Run the garbage collector |
| A | Toggle auto GC |
| L | Tidy the heap layout (unpin dragged cards) |
| E | Focus the code editor |
| R | Restore the example's original code |
| 1 – 9 | Load example 1–9 |
| Esc | Clear object selection (in the editor: press Esc, then Tab to leave it) |
| Shift + Arrows | Move the focused heap card |

`?`, `[`, `]` and `Shift+D` are the shared shortcuts (help sheet, previous / next playground, theme).

## Architecture

```
js/data/config.js        memory model, limits, layout sizes, copy, legend
js/data/presets.js       the 13 examples and their lessons
js/core/lexer.js         forgiving JS tokenizer (highlighting + statement splitting)
js/core/instrumenter.js  splits statements, wraps functions with frame enter/leave, inserts trace calls
js/core/tracer.js        MemoryTracer (Emitter): compiles, runs, snapshots stack + heap per step
js/core/timeline.js      Timeline (Emitter): cursor, GC policy (auto / manual sweeps), views, links, stats
js/core/narrator.js      diff of two views -> explanation events
js/core/layout.js        deterministic heap-card layout (depth columns or masonry)
js/ui/*.js               CodeEditor, StackView, HeapView, ArrowLayer, Inspector, Transport, NumberTween (Components)
js/main.js               composition root: wiring, shortcuts, persistence
```

The tracer runs your code with `new Function` in strict mode, so the engine's own semantics apply (closures, shadowing, TDZ). Snapshot closures created inside each scope read the bindings. Object ids and heap addresses come from allocation order, so traces are deterministic.

If deep instrumentation fails to compile, the tracer falls back to top-level statements only. If the source has a real syntax error, it reports the error and its line.

Limits: synchronous code only (timers and promises are not traced). Block-scoped variables inside loops and `if` blocks are not shown. Traces stop after 400 steps. A single-line infinite loop cannot be interrupted.

## Tests

```bash
cd experiments
node tools/test-unit.mjs stack-vs-heap           # unit: data, lexer, instrumenter, tracer, timeline, narrator, layout, routing
node tests/e2e/run.mjs stack-vs-heap --shots     # smoke + tests/stack-vs-heap.e2e.mjs
```
