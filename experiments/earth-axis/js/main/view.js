/** Globe or map, hemisphere, span and layers. */
JB.module('pg.earthAxis.main.view', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs } = JB.dom;
  const { poles, drift } = E;
  Object.assign(app, { setSpan, setView, setHemisphere, setLayer, stepYear });

  function setSpan(id, quiet) {
    const s = poles.SPANS[id];
    if (!s) return;
    app.span = s;
    app.store.set('span', id);
    app.timeline.setSpan(s.from, s.to);
    app.spark.set(drift.speedSeries(poles.north, s.from, s.to));
    qs('[data-spark-span]').textContent = s.from + ' to ' + s.to;
    app.spanSeg.set(id, true);
    app.schedule(['year']);
    if (!quiet) JB.toast('Timeline: ' + s.label + ' (' + s.model + ')', { icon: 'fa-timeline' });
  }

  function setView(v, quiet) {
    if (v === 'globe' && app.globeStatus === 'failed') { app.viewSeg.set('map', true); if (!quiet) JB.toast('3D globe unavailable here: staying on the polar map', { type: 'error' }); return; }
    app.view = v;
    app.stage.dataset.view = v;
    qs('#ea-map').hidden = v !== 'map';
    app.viewSeg.set(v, true);
    app.globe.setHidden(v === 'map');
    app.store.set('view', v);
    if (v === 'globe') { const p = app.globe.pov(); if (p) app.explorer.set({ observer: p }); }
    app.render(null);
    if (!quiet) JB.toast(v === 'map' ? 'Polar map: click anywhere to move the observation point' : '3D globe', { icon: v === 'map' ? 'fa-compass' : 'fa-globe' });
  }

  function setHemisphere(hm, quiet) {
    app.map.setHemisphere(hm);
    app.hemiSeg.set(hm, true);
    app.store.set('hemi', hm);
    if (!quiet) JB.toast((hm === 'north' ? 'Northern' : 'Southern') + ' polar map', { icon: 'fa-compass' });
  }

  const LAYER_LABEL = app.LAYER_LABEL = { rotate: 'Auto-rotate', atmosphere: 'Atmosphere', borders: 'Country borders', trail: 'Drift trails', circles: 'Tilt circles', labels: 'Labels', graticule: 'Graticule' };
  function setLayer(name, on, fromKey) {
    app.layers[name] = on;
    app.store.set('layers', app.layers);
    app.layerUI.set(name, on);
    app.globe.setLayer(name, on);
    const extra = name === 'rotate' && on && app.reduced ? ' (reduced motion is on)' : '';
    JB.toast(LAYER_LABEL[name] + (on ? ' on' : ' off') + extra, { icon: on ? 'fa-toggle-on' : 'fa-toggle-off', duration: 1400 });
    if (fromKey) JB.dom.replay(qs('#ea-layers input[data-layer="' + name + '"]').closest('label'), 'ea-flash');
  }

  function stepYear(d) { app.timeline.pause(); app.act(true, true); app.timeline.step(d); }
});
