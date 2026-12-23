/** Drawing what the model says. */
JB.module('pg.attentionSandbox.main.render', (JB) => (app) => {
  const { qs, esc, replay } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const headsData = NS.heads;
  const ui = NS.ui;
  Object.assign(app, { paintFocus, stepFocus, render, setStatus });

  const current = app.current = () => {
    const n = app.model.result.tokens.length;
    const f = app.focus.cell ? app.focus.cell.i : app.focus.hover >= 0 ? app.focus.hover : app.focus.pinned;
    return f >= 0 && f < n ? f : -1;
  };
  function paintFocus() {
    const r = app.model.result;
    const f = current();
    app.strip.setFocus(f, f >= 0 ? r.weights[f] : null, app.focus.pinned);
    app.map.setFocus(f);
    app.flow.setFocus(f);
    app.heat.setFocus(app.focus.cell ? -1 : f, app.focus.cell);
    app.inspector.show(f >= 0 ? app.model.rowStats(f) : null, r);
  }

  function stepFocus(dir) {
    const n = app.model.result.tokens.length;
    if (!n) return;
    const from = current();
    app.focus.hover = -1; app.focus.cell = null;
    app.focus.pinned = from < 0 ? (dir > 0 ? 0 : n - 1) : (from + dir + n) % n;
    paintFocus();
  }

  /* ---------- render ---------- */
  function paintAnalogy() {
    const hd = headsData.byId(app.model.state.head);
    qs('#as-analogy-title').innerHTML = '<i class="fa-solid ' + esc(hd.analogy.icon) + '" aria-hidden="true"></i> ' + esc(hd.analogy.title);
    qs('#as-analogy-text').innerHTML = ui.emph(hd.analogy.text);
    qs('#as-how').textContent = hd.how;
    qs('#as-heat-head').textContent = hd.name;
    replay(qs('#as-analogy-body'), 'as-swap');
  }

  function render(changed) {
    const r = app.model.result;
    const n = r.tokens.length;
    if (app.focus.pinned >= n) app.focus.pinned = -1;
    if (app.focus.hover >= n) app.focus.hover = -1;
    if (app.focus.cell && (app.focus.cell.i >= n || app.focus.cell.j >= n)) app.focus.cell = null;
    app.controls.sync(app.model.state, app.speed);
    app.controls.setCount(n, r.total);
    app.strip.render(r);
    app.map.setData(r);
    app.flow.setData(r);
    app.heat.setData(r);
    app.inspector.summary(r, app.model.meanEntropy(), app.model.dims);
    if (!changed || changed.includes('head')) paintAnalogy();
    paintFocus();
    app.store.set('state', app.model.state);
  }
  function setStatus(busy) {
    app.status.classList.toggle('live', !busy);
    app.status.classList.toggle('accent', busy);
    app.status.lastElementChild.textContent = busy ? 'Computing…' : 'Attention kernel live';
  }
});
