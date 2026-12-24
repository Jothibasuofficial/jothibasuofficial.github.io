/** Wiring the page. */
JB.module('pg.handleCard.main.events', (JB) => (app) => {
  const { qs } = JB.dom;
  const { link, siteList: sites, OptionsPanel } = JB.pg.handleCard;

  window.addEventListener('popstate', () => {
    const before = app.site().key(app.state.handle), year = app.state.year;
    app.state = link.parse(location.search);
    app.input.value = app.state.handle; app.showSite(app.state.site); app.showFieldError('');
    app.showView();
    if (app.site().key(app.state.handle) !== before || !app.data) app.load(); else { if (app.state.year !== year) app.loadYear(); app.draw(); app.renderStatus(); app.ready(); }
  });
  app.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = link.readHandle(app.input.value, app.sitePick.value);
    if (r.error) { app.showFieldError(r.error); app.input.focus(); return; }
    app.input.blur();
    app.go(r.handle, r.site);
  });
  app.input.addEventListener('input', () => {
    app.showFieldError('');
    const owner = sites.owner(app.input.value.trim()); // a pasted address picks its site
    if (owner) app.showSite(owner.id);
  });
  app.sitePick.addEventListener('change', () => { app.showSite(app.sitePick.value); app.showFieldError(''); app.input.focus(); app.input.select(); });

  /* ---------- options ---------- */
  const panel = app.panel = new OptionsPanel(qs('#hc-options')).mount();
  panel.on('change', app.change);
  [app.small, app.upright].forEach((m) => m.addEventListener('change', () => app.draw()));
  qs('#hc-full').addEventListener('click', () => app.openView(false));
  qs('#hc-edit').addEventListener('click', () => app.openView(true));
  qs('#hc-own').addEventListener('click', app.typeName);
  app.copyBtn.addEventListener('click', app.copyLink);
  app.pngBtn.addEventListener('click', app.savePNG);
  app.imageBtn.addEventListener('click', app.copyImage);
  app.linkBox.addEventListener('focus', () => app.linkBox.select());
  app.linkBox.addEventListener('blur', app.showLinkEnd);
});
