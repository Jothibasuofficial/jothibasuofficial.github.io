/** Shortcuts and the first card. */
JB.module('pg.handleCard.main.start', (JB) => (app) => {
  const { options: O } = JB.pg.handleCard;

  /* ---------- shortcuts ---------- */
  JB.shortcuts.register({ key: '/', label: 'Type a username', run: () => { app.input.focus(); app.input.select(); } });
  JB.shortcuts.register({ key: 'c', label: 'Copy the link', run: app.copyLink });
  JB.shortcuts.register({ key: 'd', label: 'Download the PNG', run: app.savePNG });
  JB.shortcuts.register({ key: 't', label: 'Next finish', run: () => { const i = O.themes.findIndex((t) => t.id === app.state.theme); app.change({ theme: O.themes[(i + 1) % O.themes.length].id }); } });

  app.input.value = app.state.handle;
  JB.pg.handleCard.app = { load: app.load, get state() { return app.state; }, get data() { return app.data; } };
  app.load();
});
