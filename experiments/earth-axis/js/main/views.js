/** Views and controls. */
JB.module('pg.earthAxis.main.views', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs } = JB.dom;
  const { poles, places, config, copy } = E;
  const fmt = E.format;
  const { Seg, Readouts, Sparkline } = E.controls;

  /* ------------------------------------------------------------ views */
  app.globe = new E.GlobeView(qs('#globe-viz'), { config, places, poles, reduced: app.reduced, layers: app.layers, paletteFrom: app.space }).mount();
  app.map = new E.PolarMap(qs('#ea-map'), { poles, places }).mount();
  app.tilt = new E.TiltDiagram(qs('#ea-tilt')).mount();
  app.tbar = new E.TimelineBar(qs('#ea-timeline'), { timeline: app.timeline, milestones: copy.milestones }).mount();
  app.search = new E.TerritorySearch(qs('#ea-search')).mount();
  app.placeList = new E.panels.PlaceList(qs('#ea-places'), { places }).mount();
  app.info = new E.panels.InfoCard(qs('#ea-info'), { places, prompt: copy.selectPrompt }).mount();
  app.countryCard = new E.panels.CountryCard(qs('#country-intel')).mount();
  const layerUI = app.layerUI = new E.panels.LayerSwitches(qs('#ea-layers')).mount();
  Object.keys(app.layers).forEach((k) => layerUI.set(k, app.layers[k]));
  app.spark = new Sparkline(qs('#ea-spark')).mount();

  app.viewSeg = new Seg(qs('#ea-view')).mount();
  app.hemiSeg = new Seg(qs('#ea-hemi')).mount();
  const spanSeg = app.spanSeg = new Seg(qs('#ea-span')).mount();
  const speedSeg = app.speedSeg = new Seg(qs('#ea-speed')).mount();
  app.seasonSeg = new Seg(qs('#ea-season')).mount();
  spanSeg.set(app.span.id, true);
  speedSeg.set(app.speedOf(app.store.get('speed', '2x')).id, true);
  app.readouts = new Readouts(qs('.ea-workspace'), {
    reduced: app.reduced,
    formats: {
      distN: app.km, distMag: app.km, nOff: app.km, sOff: app.km,
      speed: (v) => fmt.int(v) + ' km/h',
      decl: (v) => fmt.bearing(v),
      daylight: (v) => fmt.hours(v),
      noon: (v) => fmt.fixed(v, 1) + '°',
      yearBadge: (v) => String(Math.round(v)),
      nSpeed: (v) => fmt.fixed(v, 1) + ' km/yr', sSpeed: (v) => fmt.fixed(v, 1) + ' km/yr',
      obliquity: (v) => fmt.fixed(v, 3) + '°',
      subsolar: (v) => fmt.lat(v, 1),
      polar: (v) => fmt.fixed(v, 2) + '°',
    },
  }).mount();
  app.queued = null;
});
