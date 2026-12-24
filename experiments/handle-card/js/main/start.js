/** Shortcuts and the first card. */
JB.module('pg.handleCard.main.start', (JB) => (app) => {
  const { options: O } = JB.pg.handleCard;

  /* ---------- shortcuts ---------- */
  JB.shortcuts.register({ key: '/', label: 'Type a username', run: app.typeName });
  JB.shortcuts.register({ key: 'c', label: 'Copy the link', run: app.copyLink });
  JB.shortcuts.register({ key: 'd', label: 'Download the PNG', run: app.savePNG });
  const next = (list, key) => () => { const i = list.findIndex((x) => x.id === app.state[key]); app.change({ [key]: list[(i + 1) % list.length].id }); };
  JB.shortcuts.register({ key: 't', label: 'Next finish', run: next(O.themes, 'theme') });
  JB.shortcuts.register({ key: 'p', label: 'Next pattern', run: next(O.patterns, 'pattern') });

  JB.shortcuts.register({ key: 'y', label: 'Contributions of the year before', run: () => {
    const { year } = app.panel, i = (year.selectedIndex + 1) % year.length;
    if (app.data && app.site().years) app.change({ year: Number(year.options[i].value) || null });
  } });

  JB.shortcuts.register({ key: 'f', label: 'Full view, and back', run: () => app.openView(!app.state.edit) });
  JB.shortcuts.register({ key: 'esc', label: 'Leave full view', hidden: true, when: () => !app.state.edit, run: () => app.openView(true) });

  app.input.value = app.state.handle;
  app.showSite(app.state.site);
  app.showView();
  JB.pg.handleCard.app = { load: app.load, get state() { return app.state; }, get data() { return app.data; } };
  app.load();
});
