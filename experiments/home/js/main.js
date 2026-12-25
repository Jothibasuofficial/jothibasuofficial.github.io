/**
 * Catalogue page composition root (experiments/index.html).
 * Wires pure state (CatalogView) to UI components (CardGrid, CommandPalette,
 * ContinueStrip). Each piece is independently testable; this file only connects them.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.home;
  // One after the other, each in its own task, so a slow phone can paint and answer a tap in between
  const parts = [main.render, main.surprise, main.commands, main.state, main.events, main.extras];
  (function next() { const install = parts.shift(); if (!install) return; install(app); setTimeout(next); })();
});
