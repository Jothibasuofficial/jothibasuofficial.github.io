/** First picture. */
JB.module('pg.earthAxis.main.start', (JB) => (app) => {
  const E = JB.pg.earthAxis;

  /* ------------------------------------------------------------ boot */
  app.setSpan(app.span.id, true);
  app.setHemisphere(app.store.get('hemi', 'north'), true);
  app.setView(app.store.get('view', 'globe') === 'map' ? 'map' : 'globe', true);
  app.render(null);
  // the 1.8 MB library and textures load after the page itself, so first paint and `load` stay fast
  if (document.readyState === 'complete') setTimeout(app.startGlobe, 0);
  else window.addEventListener('load', () => setTimeout(app.startGlobe, 0), { once: true });

  // handle for e2e tests and the console
  E.app = { get pending() { return !!app.queued; }, explorer: app.explorer, timeline: app.timeline, globe: app.globe, map: app.map, readouts: app.readouts, search: app.search, get view() { return app.view; }, get status() { return app.globeStatus; }, get layers() { return app.layers; }, get selectedCountry() { return app.selectedCountry; }, selectPlace: app.selectPlace, selectCountry: app.selectCountry, setView: app.setView, setLayer: app.setLayer, setSpan: app.setSpan, resetView: app.resetView };
});
