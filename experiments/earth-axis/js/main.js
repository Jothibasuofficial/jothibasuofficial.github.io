/**
 * Earth Axis Explorer: composition root.
 * Wires the pure core (Explorer state, drift Timeline) to the views (GlobeView or
 * PolarMap, panels, timeline bar), registers keyboard shortcuts and persists prefs.
 * No science lives here: numbers come from Explorer.snapshot().
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.earthAxis;
  [main.render, main.places, main.view, main.globe, main.state, main.views, main.events, main.shortcuts, main.start].forEach((install) => install(app));
});
