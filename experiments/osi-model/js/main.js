/**
 * OSI Model Explorer: composition root.
 * Wires the pure core (timeline + Transmission state machine) to the views
 * (LayerStack, Topology, PduView, Inspector, SegControl), owns persistence,
 * keyboard shortcuts and toasts. No simulation logic lives here.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.osiModel;
  [main.clock, main.render, main.panels, main.actions, main.views, main.events, main.shortcuts].forEach((install) => install(app));
});
