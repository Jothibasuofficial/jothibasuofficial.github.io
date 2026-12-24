/** Running and playing a program. */
JB.module('pg.jsVisualize.main.trace', (JB) => (app) => {
  Object.assign(app, { trace, openVisualize, togglePlay });

  /* ---------- actions ---------- */
  function trace(auto) {
    app.player.pause();
    app.dialog.close();
    const res = app.session.load(app.editor.getValue());
    app.setStale(false);
    if (!res.ok) { app.showError(res.error); return res; }
    JB.toast(res.limited ? app.t('toastLimit') : app.t('toastTraced', { n: res.total }), { type: res.limited ? 'error' : 'success', icon: res.limited ? 'fa-hand' : 'fa-route' });
    JB.smallScreen.show(document.getElementById('transport'));
    if (auto) app.player.play();
    return res;
  }
  const ensureTrace = () => { if (!app.session.loaded || app.stale) return trace(false).ok; return true; };

  function openVisualize() {
    app.player.pause();
    app.dialog.open();
  }

  const step = (fn) => () => { app.player.pause(); if (ensureTrace()) fn(); };
  app.next = step(() => app.session.next());
  app.prev = step(() => app.session.prev());
  app.first = step(() => app.session.first());
  app.last = step(() => app.session.last());
  function togglePlay() {
    if (app.player.playing) { app.player.pause(); return; }
    if (!app.session.loaded || app.stale) { trace(true); return; }
    app.player.play();
  }
});
