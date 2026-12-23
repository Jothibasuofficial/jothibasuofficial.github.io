/**
 * Catalogue page composition root (experiments/index.html).
 * Wires pure state (CatalogView) to UI components (CardGrid, CommandPalette,
 * ContinueStrip). Each piece is independently testable; this file only connects them.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.home;
  [main.render, main.surprise, main.commands, main.state, main.events, main.extras].forEach((install) => install(app));
});
