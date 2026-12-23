/** Saved choices and state. */
JB.module('pg.earthAxis.main.state', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs, qsa, esc } = JB.dom;
  const { poles, places, config, copy, drift } = E;

  const reduced = app.reduced = JB.dom.prefersReducedMotion();
  const store = app.store = new JB.core.Store('jb.earth-axis');
  const params = new URLSearchParams(location.search);
  app.forceFallback = params.get('globe') === 'off';

  /* ------------------------------------------------------------ state */
  app.explorer = new E.Explorer({ poles, places, config, year: poles.TO, day: 172 });
  app.span = poles.SPANS[store.get('span', 'modern')] || poles.SPANS.modern;
  const speedOf = app.speedOf = (id) => (config.speeds.find((s) => s.id === id) || config.speeds[1]);
  app.timeline = new drift.Timeline({ from: app.span.from, to: app.span.to, year: poles.TO, speed: speedOf(store.get('speed', '2x')).yps });
  const layers = app.layers = Object.assign({}, E.GlobeView.LAYERS, store.get('layers', {}));
  if (reduced) layers.rotate = false; // prefers-reduced-motion: never start spinning on its own
  app.view = 'globe';
  app.globeStatus = 'loading';
  app.index = null;
  app.selectedCountry = null;
  app.fx = { animate: false, pop: false }; // visual treatment for the next render

  /* ------------------------------------------------------------ elements */
  app.stage = qs('#ea-stage');
  app.space = qs('#ea-space');
  app.coord = qs('#ea-coord');
  app.loaderEl = qs('#ea-loader');
  const fallbackEl = app.fallbackEl = qs('#ea-fallback');
  app.dayRange = qs('#ea-day');
  app.dayOut = qs('#ea-day-out');
  app.phenom = qs('#ea-phenom');

  // static copy
  qsa('[data-copy]').forEach((n) => { const c = copy.cards[n.dataset.copy]; if (c) n.textContent = c.text; });
  qsa('[data-copy-title]').forEach((n) => { const c = copy.cards[n.dataset.copyTitle]; if (c) n.textContent = c.title; });
  qs('[data-fb-title]', fallbackEl).textContent = copy.fallback.title;
  qs('[data-fb-text]', fallbackEl).textContent = copy.fallback.text;

  // generated segmented controls
  qs('#ea-speed').innerHTML = config.speeds.map((s) => '<button type="button" data-value="' + s.id + '" aria-pressed="false" aria-label="Playback speed ' + s.label + ' (' + s.yps + ' years per second)">' + s.label + '</button>').join('');
  qs('#ea-season').innerHTML = copy.seasons.map((s) => '<button type="button" data-value="' + s.id + '" aria-pressed="false" aria-label="' + esc(s.label) + '"><b>' + esc(s.short) + '</b><small>' + esc(s.label.split(' ')[1]) + '</small></button>').join('');
});
