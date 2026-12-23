/** Keyboard shortcuts. */
JB.module('pg.earthAxis.main.shortcuts', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { places, copy } = E;
  const sc = JB.shortcuts;

  sc.register({ key: 'space', when: app.notOnControl, label: 'Play / pause magnetic drift', run: () => app.timeline.toggle() });
  sc.register({ key: 'arrowright', when: app.notOnControl, label: 'Next year', run: () => app.stepYear(1) });
  sc.register({ key: 'arrowleft', when: app.notOnControl, label: 'Previous year', run: () => app.stepYear(-1) });
  sc.register({ key: 'shift+arrowright', when: app.notOnControl, label: 'Forward 10 years', run: () => app.stepYear(10) });
  sc.register({ key: 'shift+arrowleft', when: app.notOnControl, label: 'Back 10 years', run: () => app.stepYear(-10) });
  sc.register({ key: 'home', when: app.notOnControl, label: 'First year of the span', run: () => { app.timeline.pause(); app.act(true, true); app.timeline.setYear(app.timeline.from); } });
  sc.register({ key: 'end', when: app.notOnControl, label: 'Latest year (2025)', run: () => { app.timeline.pause(); app.act(true, true); app.timeline.setYear(app.timeline.to); } });
  places.list.forEach((p) => sc.register({ key: p.key, label: 'Fly to ' + p.name, run: () => app.selectPlace(p.id) }));
  sc.register({ key: '0', label: 'Reset view', run: app.resetView });
  sc.register({ key: 'v', label: 'Switch 3D globe / polar map', run: () => app.setView(app.view === 'globe' ? 'map' : 'globe') });
  sc.register({ key: 'h', label: 'Polar map: switch hemisphere', run: () => { if (app.view !== 'map') app.setView('map', true); app.setHemisphere(app.map.hemi === 'north' ? 'south' : 'north'); app.render(null); } });
  sc.register({ key: 's', label: 'Next season (equinox / solstice)', run: () => { const i = copy.seasons.findIndex((x) => x.id === app.seasonSeg.value); app.seasonSeg.set(copy.seasons[(i + 1) % copy.seasons.length].id); } });
  sc.register({ key: 'y', label: 'Switch timeline span (1900+ / 1590+)', run: () => app.setSpan(app.span.id === 'modern' ? 'historic' : 'modern') });
  [['r', 'rotate'], ['a', 'atmosphere'], ['b', 'borders'], ['t', 'trail'], ['c', 'circles'], ['l', 'labels'], ['g', 'graticule']].forEach(([k, name]) =>
    sc.register({ key: k, label: 'Toggle ' + app.LAYER_LABEL[name].toLowerCase(), run: () => app.setLayer(name, !app.layers[name], true) }));
  sc.register({ key: ['+', '='], label: 'Zoom in', run: () => app.globe.zoomBy(0.7) });
  sc.register({ key: '-', label: 'Zoom out', run: () => app.globe.zoomBy(1.4) });
  sc.register({ key: '/', label: 'Search territory', run: () => app.search.focus() });
});
