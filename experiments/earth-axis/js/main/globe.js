/** Starting the globe, or explaining why it cannot start. */
JB.module('pg.earthAxis.main.globe', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs } = JB.dom;
  const { places, config } = E;
  Object.assign(app, { startGlobe });

  function loadCountries() {
    E.loader.json(config.countries, config.loadTimeoutMs).then(({ value }) => {
      const features = (value && value.features) || [];
      app.index = new E.CountryIndex(features);
      app.search.setIndex(app.index);
      // borders are progressive enhancement: build the 177 polygon meshes once the globe is up and the page is idle
      const addBorders = () => { const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600)); idle(() => app.globe.setCountries(features), { timeout: 4000 }); };
      if (app.globeStatus === 'ready') addBorders(); else app.globe.once('ready', addBorders);
    }).catch(() => app.search.setState('error'));
  }

  function fallback(err) {
    app.globeStatus = 'failed';
    app.stage.dataset.state = 'fallback';
    app.loaderEl.hidden = true;
    app.fallbackEl.hidden = false;
    const b = qs('#ea-view [data-value="globe"]');
    b.disabled = true; b.dataset.tip = 'WebGL unavailable';
    app.setView('map', true);
    app.layerUI.el.classList.add('is-off');
    if (err) console.warn('[earth-axis] 3D globe unavailable, using the polar map:', err.message || err);
  }

  function ready() {
    app.globeStatus = 'ready';
    app.stage.dataset.state = 'ready';
    app.loaderEl.hidden = true;
    app.render(null);
    // the original intro: glide to the observation zone
    const H = places.HOME_VIEW;
    setTimeout(() => { if (app.view === 'globe' && !app.explorer.state.selected) app.globe.flyTo(H, H.altitude, config.introFlyMs); }, app.reduced ? 0 : 1000);
  }

  function startGlobe() {
    if (app.forceFallback) { fallback(null); loadCountries(); return; }
    // every mirror has its own timeout in the loader, so a dead CDN ends in the fallback, never a spinner
    app.globe.once('ready', () => { if (app.globeStatus === 'loading') ready(); });
    app.globe.start(JB.theme.get()).then(loadCountries, (err) => { fallback(err); loadCountries(); });
  }
});
