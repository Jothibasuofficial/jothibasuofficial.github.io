/** Handle Card composition root: address -> state -> profile -> card. */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.handleCard;
  [main.render, main.year, main.load, main.address, main.view, main.share, main.state, main.events, main.start].forEach((install) => install(app));
});
