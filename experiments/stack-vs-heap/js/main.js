/**
 * Stack vs Heap Arena: composition root.
 * Wires the pure core (MemoryTracer -> Timeline -> narrator / layout) to the UI
 * components (CodeEditor, StackView, HeapView, ArrowLayer, Inspector, Transport),
 * registers keyboard shortcuts and persists preferences. No rendering logic of
 * its own beyond orchestration.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.stackVsHeap;
  [main.render, main.selection, main.actions, main.views, main.events, main.controls, main.shortcuts, main.start].forEach((install) => install(app));
});
