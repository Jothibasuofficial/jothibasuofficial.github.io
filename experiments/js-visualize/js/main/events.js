/** Wiring session, views and buttons. */
JB.module('pg.jsVisualize.main.events', (JB) => (app) => {
  const { qs } = JB.dom;

  app.session.on('step', (e) => app.renderStep(e.step, e.prevStep));
  app.session.on('clear', () => app.renderStep(null));
  app.player.on('play', () => app.transport.render({ playing: true }));
  app.player.on('pause', () => app.transport.render({ playing: false }));
  app.player.on('end', () => JB.toast(app.t('toastDone'), { type: 'success', icon: 'fa-flag-checkered' }));
  app.dialog.on('auto', () => app.trace(true));
  app.dialog.on('manual', () => app.trace(false));

  /* ---------- inputs ---------- */
  app.transport.on('next', app.next);
  app.transport.on('prev', app.prev);
  app.transport.on('first', app.first);
  app.transport.on('last', app.last);
  app.transport.on('toggle', app.togglePlay);
  app.transport.on('seek', (i) => { app.player.pause(); app.session.go(i); });
  app.transport.on('speed', (s) => app.setSpeed(s));
  app.langSeg.on('change', (l) => app.setLang(l));
  app.presetSel.addEventListener('change', () => app.loadPreset(app.presetSel.value));
  qs('#visualize').addEventListener('click', app.openVisualize);
  qs('#reset-code').addEventListener('click', () => { app.loadPreset(app.presetId, { silent: true }); JB.toast(app.t('toastRestored'), { type: 'success', icon: 'fa-rotate-left' }); });
  app.editor.on('change', (v) => {
    app.store.set('code', v);
    if (app.session.loaded || app.session.error) app.setStale(true);
    if (app.player.playing) app.player.pause();
  });
  app.idle = () => !app.dialog.isOpen;
});
