/** State and elements. */
JB.module('home.main.state', (JB) => (app) => {
  const { qs, qsa } = JB.dom;
  const catalog = JB.catalog.catalog;
  const CatalogView = JB.home.CatalogView;

  /* ---------- state ---------- */
  const categories = app.categories = catalog.categories().map((c) => c.name);
  app.view = new CatalogView(catalog.all(), CatalogView.fromQuery(location.search, categories));
  new JB.home.LabBench(qs('#lab-bench')).mount();
  app.grid = new JB.home.CardGrid(qs('#grid')).mount();
  app.input = qs('#q');
  app.chips = qsa('#filters .jb-chip');
  app.sortBtns = qsa('#sort button');

  /* ---------- segmented control thumb ---------- */
  const seg = qs('#sort');
  const thumb = app.thumb = document.createElement('span');
  thumb.className = 'jb-seg-thumb';
  seg.prepend(thumb);
});
