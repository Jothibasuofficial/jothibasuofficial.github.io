/** Wiring the model, views and controls. */
JB.module('pg.earthAxis.main.events', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs, qsa } = JB.dom;
  const { copy, sun } = E;
  const fmt = E.format;

  app.explorer.on('change', ({ changed }) => app.schedule(changed));

  /* ------------------------------------------------------------ wiring */
  app.timeline.on('change', ({ year }) => { if (!app.timeline.playing) app.act(true, false); app.explorer.set({ year }); });
  let stopTick = null;
  app.timeline.on('play', () => { if (!stopTick) stopTick = JB.core.ticker.add((dt) => app.timeline.tick(dt)); });
  app.timeline.on('pause', () => { if (stopTick) { stopTick(); stopTick = null; } });
  app.timeline.on('end', ({ year }) => {
    const s = app.explorer.snapshot();
    JB.toast('Reached ' + Math.round(year) + ': magnetic north is ' + fmt.int(s.north.offsetKm) + ' km from the geographic pole', { type: 'success', duration: 3200 });
  });
  app.tbar.on('milestone', (m) => { if (m) JB.toast(m.label, { icon: 'fa-flag', duration: 3200 }); });

  app.placeList.on('select', app.selectPlace);
  app.search.on('pick', (c) => app.selectCountry(c, true));
  app.layerUI.on('toggle', ({ name, on }) => app.setLayer(name, on));
  app.viewSeg.on('change', (v) => app.setView(v));
  app.hemiSeg.on('change', (v) => { app.setHemisphere(v); app.render(null); });
  app.spanSeg.on('change', (id) => app.setSpan(id));
  app.speedSeg.on('change', (id) => { const s = app.speedOf(id); app.timeline.setSpeed(s.yps); app.store.set('speed', id); JB.toast('Playback ' + s.label + ' · ' + s.yps + ' years/s', { icon: 'fa-gauge-high', duration: 1400 }); });
  app.seasonSeg.on('change', (id) => { const s = copy.seasons.find((x) => x.id === id); app.act(true, true); app.explorer.set({ day: s.day }); JB.toast(s.label + ' · Sun over ' + fmt.lat(sun.solarDeclinationDeg(s.day, Math.floor(app.explorer.state.year)), 1), { icon: 'fa-sun', duration: 1600 }); });
  app.dayRange.addEventListener('input', () => { app.act(true, false); app.explorer.set({ day: Number(app.dayRange.value) }); });
  qs('#ea-reset').addEventListener('click', app.resetView);
  qsa('[data-zoom]').forEach((b) => b.addEventListener('click', () => app.globe.zoomBy(b.dataset.zoom === 'in' ? 0.7 : 1.4)));
  qs('[data-fb-close]', app.fallbackEl).addEventListener('click', () => { app.fallbackEl.hidden = true; });

  app.map.on('pick', (p) => { app.act(true, true); app.explorer.set({ observer: { lat: p.lat, lng: p.lng } }); JB.toast('Observation point ' + fmt.latLng(p), { icon: 'fa-location-crosshairs', duration: 1400 }); });
  app.globe.on('pov', (p) => { if (app.view === 'globe') app.explorer.set({ observer: p }); });
  app.globe.on('place', app.selectPlace);
  app.globe.on('country', (f) => app.selectCountry(app.index ? app.index.byFeature(f) : E.CountryIndex.normalise(f), false));
  JB.theme.onChange((mode) => app.globe.setTexture(mode));
  // focused sliders / switches keep their native keys (arrows, Home/End, Space)
  app.notOnControl = () => { const a = document.activeElement; return !(a && a.tagName === 'INPUT' && (a.type === 'range' || a.type === 'checkbox')); };
});
