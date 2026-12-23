/** Wiring views, model and buttons. */
JB.module('pg.attentionSandbox.main.events', (JB) => (app) => {
  const { qs } = JB.dom;
  const NS = JB.pg.attentionSandbox;
  const presets = NS.presets;

  [app.strip, app.map, app.flow].forEach((v) => { v.on('hover', app.onHover); v.on('pick', app.onPick); });
  app.heat.on('cell', (c) => { app.focus.cell = c; app.paintFocus(); });
  app.heat.on('pick', app.onPick);
  app.model.on('change', ({ changed }) => app.render(changed));

  /* ---------- staged pipeline (Run / Enter) ---------- */
  const REVEAL = { tokenize: ['#as-tokens-panel'], embed: ['#as-map-stage'], attend: ['#as-flow-stage', '#as-heat-panel'] };
  const PENDING = app.PENDING = Object.values(REVEAL).flat();
  app.runner.on('start', () => { app.setStatus(true); PENDING.forEach((s) => qs(s).classList.add('is-pending')); });
  app.runner.on('stage', (st) => {
    st.logs.forEach((l) => app.log.add(l.type, l.msg));
    (REVEAL[st.id] || []).forEach((s) => qs(s).classList.remove('is-pending'));
  });
  app.runner.on('done', () => app.setStatus(false));

  /* ---------- intents ---------- */
  app.tempLog = 0;

  app.presetIdx = presets.findIndex((p) => p.text === app.model.state.text);

  app.controls.on('text', (text) => app.model.set({ text }));
  app.controls.on('run', () => app.run());
  app.controls.on('preset', app.loadPreset);
  app.controls.on('patch', (p) => app.applyPatch(p, false));
  app.controls.on('speed', (v) => { app.speed = app.clampSpeed(v); app.store.set('speed', app.speed); });
  qs('#as-next-preset').addEventListener('click', app.nextPreset);
  qs('#as-copy').addEventListener('click', app.copyCSV);
  qs('#as-reset').addEventListener('click', app.reset);
  qs('#as-log-clear').addEventListener('click', () => { app.log.clear(); JB.toast('Log cleared', { icon: 'fa-broom' }); });
  app.input.addEventListener('keydown', (e) => { if (e.key === 'Escape') app.input.blur(); });
  JB.theme.onChange(() => app.map.refreshColors());
  app.G = 'Attention map';
});
