/** Drawing the catalogue. */
JB.module('home.main.render', (JB) => (app) => {
  const { qs } = JB.dom;
  Object.assign(app, { render, moveThumb });

  /* ---------- render ---------- */
  function render(opts) {
    const list = app.view.compute();
    app.grid.show(list.map((e) => e.id));
    qs('#count').textContent = app.view.summary(list.length);
    qs('#empty').hidden = list.length > 0;
    app.chips.forEach((c) => { const on = c.dataset.cat === app.view.state.category; c.classList.toggle('active', on); c.setAttribute('aria-pressed', String(on)); });
    app.sortBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === app.view.state.sort)));
    moveThumb();
    if (app.input.value !== app.view.state.query) app.input.value = app.view.state.query;
    if (!(opts && opts.skipUrl)) history.replaceState(null, '', location.pathname + app.view.toQuery() + location.hash);
  }
  app.update = (patch) => { if (app.view.set(patch)) render(); };
  function moveThumb() {
    const on = app.sortBtns.find((b) => b.dataset.sort === app.view.state.sort) || app.sortBtns[0];
    app.thumb.style.width = on.offsetWidth + 'px';
    app.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
  }
});
