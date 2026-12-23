/** Wiring the page. */
JB.module('pg.handleCard.main.events', (JB) => (app) => {
  const { qs } = JB.dom;
  const { link, OptionsPanel } = JB.pg.handleCard;

  window.addEventListener('popstate', () => {
    const before = app.state.handle;
    app.state = link.parse(location.search);
    app.input.value = app.state.handle; app.showFieldError('');
    if (app.state.handle !== before || !app.data) app.load(); else app.draw();
  });
  app.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = link.readHandle(app.input.value);
    if (r.error) { app.showFieldError(r.error); app.input.focus(); return; }
    app.input.blur();
    app.go(r.handle);
  });
  app.input.addEventListener('input', () => app.showFieldError(''));

  /* ---------- options ---------- */
  const panel = app.panel = new OptionsPanel(qs('#hc-options')).mount();
  panel.on('change', app.change);
  app.small.addEventListener('change', () => app.draw());
  app.copyBtn.addEventListener('click', app.copyLink);
  app.pngBtn.addEventListener('click', app.savePNG);
  app.imageBtn.addEventListener('click', app.copyImage);
  app.linkBox.addEventListener('focus', () => app.linkBox.select());
  app.linkBox.addEventListener('blur', app.showLinkEnd);
});
