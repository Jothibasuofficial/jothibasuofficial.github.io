/** Two views of one card: full view, which a shared link opens, and the editor. */
JB.module('pg.handleCard.main.view', (JB) => (app) => {
  const { prefersReducedMotion } = JB.dom;
  Object.assign(app, { showView, openView, typeName });

  /** Match the page to `app.state.edit`. */
  function showView() { document.documentElement.classList.toggle('hc-full', !app.state.edit); }

  /** Change view. Back in the browser undoes it. Resolves when the page has changed. */
  function openView(edit) {
    if (app.state.edit === edit) return Promise.resolve();
    const change = () => { app.state = Object.assign({}, app.state, { edit }); app.save(true); showView(); app.draw(); scrollTo(0, 0); };
    if (!document.startViewTransition || prefersReducedMotion()) { change(); return Promise.resolve(); }
    const move = document.startViewTransition(change); // the card grows or shrinks into place
    move.ready.catch(() => {}); // skipped when the tab is in the background
    return move.updateCallbackDone;
  }

  /** Ready for another username, from either view. */
  function typeName() { openView(true).then(() => { app.input.focus(); app.input.select(); }); }
});
