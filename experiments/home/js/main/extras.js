/** Courses, history, palette and shortcuts. */
JB.module('home.main.extras', (JB) => (app) => {
  const { qs, qsa } = JB.dom;
  const catalog = JB.catalog.catalog;
  const CatalogView = JB.home.CatalogView;
  const shortcuts = JB.shortcuts;

  /* ---------- course progress, continue strip, visited marks ---------- */
  const courses = new JB.home.CourseCards(qs('#grid')).mount();
  const cont = new JB.home.ContinueStrip(qs('#continue'), { catalog, visits: JB.visits, courses }).mount();
  courses.on('change', () => cont.render());
  app.grid.markVisited(Object.keys(JB.visits.all()));
  cont.on('cleared', () => { qsa('.pg-visited').forEach((b) => b.remove()); JB.toast('History cleared', { type: 'success' }); });
  const palette = new JB.home.CommandPalette(null, { commands: app.commands }).mount();
  qsa('[data-open-palette]').forEach((b) => b.addEventListener('click', () => palette.open()));
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  qsa('[data-mod-key]').forEach((k) => { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });

  /* ---------- shortcuts ---------- */
  shortcuts.register({ key: '/', label: 'Search playgrounds', run: () => { app.input.focus(); app.input.select(); } });
  shortcuts.register({ key: 'mod+k', label: 'Jump to… (command palette)', allowInInputs: true, run: () => palette.toggle() });
  shortcuts.register({ key: 'shift+s', label: 'Surprise me', run: app.surprise });
  shortcuts.register({ key: 'shift+d', label: 'Toggle dark mode', group: 'General', run: () => JB.theme.toggle() });
  shortcuts.register({ key: 'escape', label: 'Clear search', allowInInputs: true, when: () => document.activeElement === app.input, run: () => { if (app.input.value) app.update({ query: '' }); else app.input.blur(); } });
  qsa('[data-shortcuts]').forEach((b) => b.addEventListener('click', () => shortcuts.toggleHelp()));

  /* ---------- go ---------- */
  new JB.home.Hood(qs('#hood')).mount();
  qs('#year').textContent = new Date().getFullYear();
  app.render({ skipUrl: !location.search });
  window.addEventListener('popstate', () => { app.view.set(CatalogView.fromQuery(location.search, app.categories)); app.render({ skipUrl: true }); });
  JB.home.app = { view: app.view, grid: app.grid, courses, palette, render: app.render, update: app.update, surprise: app.surprise };
});
