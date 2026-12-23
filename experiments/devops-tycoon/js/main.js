/**
 * DevOps Load Simulator: composition root.
 * Wires the pure engine (core/simulation.js) to the views (ui/*), drives it from
 * the shared ticker, persists the scenario + leaderboard, and registers shortcuts.
 * Nothing here simulates or renders on its own; it only connects pieces.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.devopsTycoon;
  [main.actions, main.paint, main.views, main.events, main.shortcuts].forEach((install) => install(app));
});
