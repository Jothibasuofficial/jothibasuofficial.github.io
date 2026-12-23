/** Buttons, editor and transport. */
JB.module('pg.stackVsHeap.main.controls', (JB) => (app) => {
  const { qs } = JB.dom;

  /* ---------- inputs ---------- */
  app.runBtn.addEventListener('click', () => app.visualize());
  app.select.addEventListener('change', () => app.loadPreset(app.select.value, { announce: true }));
  app.resetBtn.addEventListener('click', () => app.loadPreset(app.state.preset.id));
  app.gcBtn.addEventListener('click', app.runGC);
  app.autoGC.addEventListener('change', () => app.setAutoGC(app.autoGC.checked));
  qs('#svh-tidy').addEventListener('click', app.tidy);
  let saveT = 0;
  app.editor.on('input', (code) => {
    app.setStale(true);
    app.editor.clearError();
    clearTimeout(saveT);
    saveT = setTimeout(() => app.store.set('code', code), 250);
  });
  app.transport.on('first', () => app.timeline.first());
  app.transport.on('prev', () => app.timeline.prev());
  app.transport.on('next', () => app.timeline.next());
  app.transport.on('last', () => app.timeline.last());
  app.transport.on('seek', (i) => app.timeline.go(i, 'seek'));
  app.transport.on('tick', () => { if (!app.timeline.next()) app.transport.pause(); });
  app.transport.on('speed', (s) => app.store.set('speed', s));
  app.transport.on('play', () => { if (app.timeline.atEnd) app.timeline.first(); });

  JB.theme.onChange(() => app.arrows.follow(450));   // colours are CSS tokens; re-route after the theme transition
  let rz = 0;
  const ro = new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (app.state.view) app.render({ index: app.timeline.index, reason: 'resize' }); }); });
  ro.observe(qs('#svh-heap').parentElement);
  app.has = () => app.timeline.size > 0;
});
