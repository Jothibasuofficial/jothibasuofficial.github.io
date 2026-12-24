/** What the command palette offers. */
JB.module('home.main.commands', (JB) => (app) => {
  const catalog = JB.catalog.catalog;

  /* ---------- command palette ---------- */
  app.commands = () => catalog.live().map((e) => ({ group: 'Playgrounds', title: e.name, sub: e.category, keywords: e.tags.join(' '), icon: e.icon, color: e.color, run: () => { location.href = JB.address.page(e.path); } }))
    .concat([
      { group: 'Actions', title: 'Surprise me', sub: 'Open a random playground', icon: 'fa-shuffle', run: app.surprise },
      { group: 'Actions', title: 'Toggle dark mode', sub: 'Shift + D', icon: 'fa-circle-half-stroke', run: () => JB.theme.toggle() },
      { group: 'Actions', title: 'Clear filters', icon: 'fa-filter-circle-xmark', run: () => app.update({ category: 'All', query: '', sort: 'featured' }) },
      { group: 'Go to', title: 'Portfolio home', sub: 'jothibasuofficial.github.io', icon: 'fa-house', run: () => { location.href = JB.address.page('../'); } },
      { group: 'Go to', title: 'macOS desktop view', icon: 'fa-desktop', run: () => { location.href = JB.address.page('os-portfolio/'); } },
    ]);
});
