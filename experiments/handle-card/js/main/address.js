/** The address, the form and the options. */
JB.module('pg.handleCard.main.address', (JB) => (app) => {
  const { link, siteList: sites } = JB.pg.handleCard;
  Object.assign(app, { save, go, showFieldError, change });

  /* ---------- address ---------- */
  function save(push) {
    try { history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + link.address(app.state)); } catch (e) { /* file:// */ }
  }
  /** Show another profile. Resolves when it is on the card. */
  function go(handle, site) {
    const next = sites.byId(site), same = next.key(handle) === app.site().key(app.state.handle);
    app.state = Object.assign({}, app.state, { handle, site });
    app.input.value = handle; app.showSite(site); showFieldError('');
    save(!same);
    return app.load();
  }

  /* ---------- form ---------- */
  app.site = () => sites.byId(app.state.site);

  /** The site of the field: its name, icon and what a username looks like there. */
  app.showSite = (id) => {
    const site = sites.byId(id);
    app.sitePick.value = site.id;
    app.sitePick.previousElementSibling.className = site.icon;
    app.input.placeholder = site.hint;
  };
  function showFieldError(msg) {
    app.fieldError.textContent = msg; app.fieldError.hidden = !msg;
    app.input.toggleAttribute('aria-invalid', !!msg);
  }
  function change(patch) {
    const engrave = patch.pattern && patch.pattern !== app.state.pattern, year = 'year' in patch && patch.year !== app.state.year;
    Object.assign(app.state, patch); save(false);
    if (year) app.loadYear();
    app.draw(engrave && { engrave }); app.renderStatus(); app.ready();
  }
});
