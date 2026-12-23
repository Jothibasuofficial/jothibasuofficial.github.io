/**
 * MongoQuery Architect composition root: wires the pure engine (core/) to the
 * views (ui/), registers keyboard shortcuts and persists the last example.
 * Nothing here computes a plan; it only connects events.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.mongoArchitect;
  [main.actions, main.views, main.events, main.controls, main.shortcuts].forEach((install) => install(app));
});
