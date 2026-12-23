/**
 * JS-Visualizer Pro: composition root.
 * Wires the pure core (Interpreter -> Session -> AutoPlayer, Narrator) to the
 * views (editor, transport, narration, stack, memory, event loop, console),
 * persists preferences and registers keyboard shortcuts. No logic of its own
 * beyond routing events; every piece is independently testable.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.jsVisualize;
  [main.render, main.trace, main.settings, main.views, main.events, main.shortcuts, main.start].forEach((install) => install(app));
});
