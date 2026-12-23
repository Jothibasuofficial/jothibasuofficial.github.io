/** The address, the form and the options. */
JB.module('pg.handleCard.main.address', (JB) => (app) => {
  const { link } = JB.pg.handleCard;
  Object.assign(app, { go, showFieldError, change });

  /* ---------- address ---------- */
  function save(push) {
    try { history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + link.query(app.state)); } catch (e) { /* file:// */ }
  }
  function go(handle) {
    const same = handle.toLowerCase() === app.state.handle.toLowerCase();
    app.state = Object.assign({}, app.state, { handle });
    app.input.value = handle; showFieldError('');
    save(!same);
    return app.load();
  }

  /* ---------- form ---------- */
  function showFieldError(msg) {
    app.fieldError.textContent = msg; app.fieldError.hidden = !msg;
    app.input.toggleAttribute('aria-invalid', !!msg);
  }
  function change(patch) { Object.assign(app.state, patch); save(false); app.draw(); app.renderStatus(); }
});
