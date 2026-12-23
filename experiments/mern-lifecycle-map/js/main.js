/**
 * MERN Lifecycle Map: composition root.
 * Wires the pure Lifecycle engine (core) to the views (ui), the shared ticker,
 * persistence, the URL and keyboard shortcuts. No simulation logic lives here.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.mernLifecycleMap;
  [main.render, main.actions, main.views, main.events, main.shortcuts].forEach((install) => install(app));
});
