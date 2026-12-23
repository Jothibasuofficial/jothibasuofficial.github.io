/**
 * Kinetic XOX composition root: wires the pure Game + AI to the views
 * (BoardView, Synth, ScopeView, Hud, Segmented), persists preferences and
 * registers keyboard shortcuts. No game logic and no drawing lives here.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.kineticXox;
  [main.play, main.settings, main.views, main.gameEvents, main.controlEvents, main.shortcuts, main.start].forEach((install) => install(app));
});
