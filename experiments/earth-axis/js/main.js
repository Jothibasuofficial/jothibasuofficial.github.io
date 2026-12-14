/**
 * Earth Axis Explorer: composition root.
 * Wires the pure core (Explorer state, drift Timeline) to the views (GlobeView or
 * PolarMap, panels, timeline bar), registers keyboard shortcuts and persists prefs.
 * No science lives here: numbers come from Explorer.snapshot().
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const E = JB.pg.earthAxis;
    const { qs, qsa, esc } = JB.dom;
    const { poles, places, config, copy, drift, sun } = E;
    const fmt = E.format;
    const { Seg, Readouts, Sparkline } = E.controls;
    const reduced = JB.dom.prefersReducedMotion();
    const store = new JB.core.Store('jb.earth-axis');
    const params = new URLSearchParams(location.search);
    const forceFallback = params.get('globe') === 'off';

    /* ------------------------------------------------------------ state */
    const explorer = new E.Explorer({ poles, places, config, year: poles.TO, day: 172 });
    let span = poles.SPANS[store.get('span', 'modern')] || poles.SPANS.modern;
    const speedOf = (id) => (config.speeds.find((s) => s.id === id) || config.speeds[1]);
    const timeline = new drift.Timeline({ from: span.from, to: span.to, year: poles.TO, speed: speedOf(store.get('speed', '2x')).yps });
    const layers = Object.assign({}, E.GlobeView.LAYERS, store.get('layers', {}));
    if (reduced) layers.rotate = false; // prefers-reduced-motion: never start spinning on its own
    let view = 'globe';
    let globeStatus = 'loading';
    let index = null;
    let selectedCountry = null;
    let fx = { animate: false, pop: false }; // visual treatment for the next render

    /* ------------------------------------------------------------ elements */
    const stage = qs('#ea-stage');
    const space = qs('#ea-space');
    const coord = qs('#ea-coord');
    const loaderEl = qs('#ea-loader');
    const fallbackEl = qs('#ea-fallback');
    const dayRange = qs('#ea-day');
    const dayOut = qs('#ea-day-out');
    const phenom = qs('#ea-phenom');

    // static copy
    qsa('[data-copy]').forEach((n) => { const c = copy.cards[n.dataset.copy]; if (c) n.textContent = c.text; });
    qsa('[data-copy-title]').forEach((n) => { const c = copy.cards[n.dataset.copyTitle]; if (c) n.textContent = c.title; });
    qs('[data-fb-title]', fallbackEl).textContent = copy.fallback.title;
    qs('[data-fb-text]', fallbackEl).textContent = copy.fallback.text;

    // generated segmented controls
    qs('#ea-speed').innerHTML = config.speeds.map((s) => '<button type="button" data-value="' + s.id + '" aria-pressed="false" aria-label="Playback speed ' + s.label + ' (' + s.yps + ' years per second)">' + s.label + '</button>').join('');
    qs('#ea-season').innerHTML = copy.seasons.map((s) => '<button type="button" data-value="' + s.id + '" aria-pressed="false" aria-label="' + esc(s.label) + '"><b>' + esc(s.short) + '</b><small>' + esc(s.label.split(' ')[1]) + '</small></button>').join('');

    /* ------------------------------------------------------------ views */
    const globe = new E.GlobeView(qs('#globe-viz'), { config, places, poles, reduced, layers, paletteFrom: space }).mount();
    const map = new E.PolarMap(qs('#ea-map'), { poles, places }).mount();
    const tilt = new E.TiltDiagram(qs('#ea-tilt')).mount();
    const tbar = new E.TimelineBar(qs('#ea-timeline'), { timeline, milestones: copy.milestones }).mount();
    const search = new E.TerritorySearch(qs('#ea-search')).mount();
    const placeList = new E.panels.PlaceList(qs('#ea-places'), { places }).mount();
    const info = new E.panels.InfoCard(qs('#ea-info'), { places, prompt: copy.selectPrompt }).mount();
    const countryCard = new E.panels.CountryCard(qs('#country-intel')).mount();
    const layerUI = new E.panels.LayerSwitches(qs('#ea-layers')).mount();
    Object.keys(layers).forEach((k) => layerUI.set(k, layers[k]));
    const spark = new Sparkline(qs('#ea-spark')).mount();

    const viewSeg = new Seg(qs('#ea-view')).mount();
    const hemiSeg = new Seg(qs('#ea-hemi')).mount();
    const spanSeg = new Seg(qs('#ea-span')).mount();
    const speedSeg = new Seg(qs('#ea-speed')).mount();
    const seasonSeg = new Seg(qs('#ea-season')).mount();
    spanSeg.set(span.id, true);
    speedSeg.set(speedOf(store.get('speed', '2x')).id, true);

    const km = (v) => fmt.int(Math.abs(v)) + ' km';
    const readouts = new Readouts(qs('.ea-workspace'), {
      reduced,
      formats: {
        distN: km, distMag: km, nOff: km, sOff: km,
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

    /* ------------------------------------------------------------ render */
    const selectedPlace = () => places.byId(explorer.state.selected);
    let queued = null;
    function schedule(changed) {
      const flags = { animate: fx.animate, pop: fx.pop, changed: new Set(changed) };
      fx = { animate: false, pop: false };
      if (queued) { flags.changed.forEach((c) => queued.changed.add(c)); queued.animate = queued.animate || flags.animate; queued.pop = queued.pop || flags.pop; }
      else queued = flags;
      // discrete user actions answer immediately; continuous updates (camera, playback) coalesce per frame
      if (flags.pop) { const q = queued; queued = null; render(q); return; }
      if (queued === flags) requestAnimationFrame(() => { const q = queued; queued = null; if (q) render(q); });
    }

    function render(q) {
      const snap = explorer.snapshot();
      const o = snap.observer;
      const all = !q || !q.changed.size;
      const time = all || q.changed.has('year') || q.changed.has('day') || q.changed.has('selected');
      const anim = { animate: !!(q && q.animate), pop: !!(q && q.pop) };

      readouts.update({ distN: o.distGeoN, speed: o.speedKmh, distMag: o.distMagN, decl: o.declination, daylight: o.daylightHours, noon: o.noonElevation }, anim);
      coord.textContent = fmt.hud(o);
      const kind = o.phenomenon, ph = copy.phenomena[kind];
      const badge = qs('[data-phenom-badge]', phenom);
      badge.className = 'jb-badge ' + (kind === 'polar-day' ? 'new' : kind === 'polar-night' ? 'accent' : '');
      badge.innerHTML = '<i class="fa-solid ' + ph.icon + '" aria-hidden="true"></i> <span>' + esc(ph.label) + '</span>';
      qs('[data-phenom-text]', phenom).textContent = ph.text;
      if (phenom.dataset.kind && phenom.dataset.kind !== kind) JB.dom.replay(badge, 'ea-pop');
      phenom.dataset.kind = kind;
      tilt.render(snap);
      if (view === 'map') map.render(snap, { span });

      if (time) {
        readouts.update({
          yearBadge: snap.yearInt, nPos: fmt.latLng(snap.north), sPos: fmt.latLng(snap.south),
          nOff: snap.north.offsetKm, sOff: snap.south.offsetKm, nSpeed: snap.north.speed, sSpeed: snap.south.speed,
          obliquity: snap.obliquity, subsolar: snap.subsolarLat, polar: snap.circles.polar, dateBadge: snap.date,
        }, anim);
        qs('[data-hud="year"]').textContent = snap.yearInt;
        qs('[data-hud="pole"]').textContent = 'NMP ' + fmt.latLng(snap.north) + ' · ' + fmt.int(snap.north.offsetKm) + ' km off';
        qs('#ea-drift-text').textContent = explorer.driftText(copy.cards.drift.template, snap);
        placeList.update(snap);
        info.render(selectedPlace(), snap, { quiet: !(q && q.changed.has('selected')) });
        if (selectedCountry) countryCard.render(selectedCountry, snap);
        spark.mark(snap.year, snap.north.speed);
        dayOut.textContent = snap.date;
        if (Number(dayRange.value) !== snap.day) dayRange.value = snap.day;
        dayRange.style.setProperty('--fill', ((snap.day - 1) / 364 * 100).toFixed(2) + '%');
        const preset = sun.nearestPreset(copy.seasons, snap.day, 1);
        seasonSeg.set(preset ? preset.id : null, true);
        globe.render(snap, { span, selected: explorer.state.selected });
      }
    }
    explorer.on('change', ({ changed }) => schedule(changed));

    function setSpan(id, quiet) {
      const s = poles.SPANS[id];
      if (!s) return;
      span = s;
      store.set('span', id);
      timeline.setSpan(s.from, s.to);
      spark.set(drift.speedSeries(poles.north, s.from, s.to));
      qs('[data-spark-span]').textContent = s.from + ' to ' + s.to;
      spanSeg.set(id, true);
      schedule(['year']);
      if (!quiet) JB.toast('Timeline: ' + s.label + ' (' + s.model + ')', { icon: 'fa-timeline' });
    }

    /* ------------------------------------------------------------ actions */
    const act = (animate, pop) => { fx = { animate, pop }; };

    function selectPlace(id) {
      const place = places.byId(id);
      if (!place) return;
      act(true, true);
      explorer.set({ selected: id });
      placeList.setSelected(id);
      const pos = explorer.placePosition(place);
      if (view === 'globe' && globeStatus === 'ready') {
        globe.flyTo(pos, places.FOCUS_ALTITUDE, config.flyMs);
        globe.pulse(pos, globe.palette[place.tone]);
      } else {
        const hemi = pos.lat >= 0 ? 'north' : 'south';
        if (map.hemi !== hemi) setHemisphere(hemi, true);
        act(true, true);
        explorer.set({ observer: { lat: pos.lat, lng: pos.lng } });
      }
      JB.toast(place.name, { icon: place.type === 'mag' ? 'fa-magnet' : 'fa-location-crosshairs', duration: 1600 });
    }

    function selectCountry(c, fromSearch) {
      if (!c) return;
      selectedCountry = c;
      countryCard.render(c, explorer.snapshot());
      globe.selectCountry(c.feature);
      if (view === 'globe' && globeStatus === 'ready') globe.flyTo(c.center, places.FOCUS_ALTITUDE, fromSearch ? config.searchFlyMs : config.flyMs);
      else { act(true, true); explorer.set({ observer: { lat: c.center.lat, lng: c.center.lng } }); }
      JB.toast(c.name + ' · ' + c.iso, { icon: 'fa-earth-asia', duration: 1600 });
    }

    function resetView() {
      explorer.set({ selected: null });
      placeList.setSelected(null);
      selectedCountry = null; countryCard.render(null); globe.selectCountry(null);
      const H = places.HOME_VIEW;
      if (view === 'globe' && globeStatus === 'ready') globe.flyTo(H, H.altitude, config.flyMs);
      else { if (map.hemi !== 'north') setHemisphere('north', true); act(true, true); explorer.set({ observer: { lat: H.lat, lng: H.lng, altitude: H.altitude } }); }
      JB.toast('View reset to the observation zone', { icon: 'fa-house' });
    }

    function setView(v, quiet) {
      if (v === 'globe' && globeStatus === 'failed') { viewSeg.set('map', true); if (!quiet) JB.toast('3D globe unavailable here: staying on the polar map', { type: 'error' }); return; }
      view = v;
      stage.dataset.view = v;
      qs('#ea-map').hidden = v !== 'map';
      viewSeg.set(v, true);
      globe.setHidden(v === 'map');
      store.set('view', v);
      if (v === 'globe') { const p = globe.pov(); if (p) explorer.set({ observer: p }); }
      render(null);
      if (!quiet) JB.toast(v === 'map' ? 'Polar map: click anywhere to move the observation point' : '3D globe', { icon: v === 'map' ? 'fa-compass' : 'fa-globe' });
    }

    function setHemisphere(hm, quiet) {
      map.setHemisphere(hm);
      hemiSeg.set(hm, true);
      store.set('hemi', hm);
      if (!quiet) JB.toast((hm === 'north' ? 'Northern' : 'Southern') + ' polar map', { icon: 'fa-compass' });
    }

    const LAYER_LABEL = { rotate: 'Auto-rotate', atmosphere: 'Atmosphere', borders: 'Country borders', trail: 'Drift trails', circles: 'Tilt circles', labels: 'Labels', graticule: 'Graticule' };
    function setLayer(name, on, fromKey) {
      layers[name] = on;
      store.set('layers', layers);
      layerUI.set(name, on);
      globe.setLayer(name, on);
      const extra = name === 'rotate' && on && reduced ? ' (reduced motion is on)' : '';
      JB.toast(LAYER_LABEL[name] + (on ? ' on' : ' off') + extra, { icon: on ? 'fa-toggle-on' : 'fa-toggle-off', duration: 1400 });
      if (fromKey) JB.dom.replay(qs('#ea-layers input[data-layer="' + name + '"]').closest('label'), 'ea-flash');
    }

    function stepYear(d) { timeline.pause(); act(true, true); timeline.step(d); }

    /* ------------------------------------------------------------ wiring */
    timeline.on('change', ({ year }) => { if (!timeline.playing) act(true, false); explorer.set({ year }); });
    let stopTick = null;
    timeline.on('play', () => { if (!stopTick) stopTick = JB.core.ticker.add((dt) => timeline.tick(dt)); });
    timeline.on('pause', () => { if (stopTick) { stopTick(); stopTick = null; } });
    timeline.on('end', ({ year }) => {
      const s = explorer.snapshot();
      JB.toast('Reached ' + Math.round(year) + ': magnetic north is ' + fmt.int(s.north.offsetKm) + ' km from the geographic pole', { type: 'success', duration: 3200 });
    });
    tbar.on('milestone', (m) => { if (m) JB.toast(m.label, { icon: 'fa-flag', duration: 3200 }); });

    placeList.on('select', selectPlace);
    search.on('pick', (c) => selectCountry(c, true));
    layerUI.on('toggle', ({ name, on }) => setLayer(name, on));
    viewSeg.on('change', (v) => setView(v));
    hemiSeg.on('change', (v) => { setHemisphere(v); render(null); });
    spanSeg.on('change', (id) => setSpan(id));
    speedSeg.on('change', (id) => { const s = speedOf(id); timeline.setSpeed(s.yps); store.set('speed', id); JB.toast('Playback ' + s.label + ' · ' + s.yps + ' years/s', { icon: 'fa-gauge-high', duration: 1400 }); });
    seasonSeg.on('change', (id) => { const s = copy.seasons.find((x) => x.id === id); act(true, true); explorer.set({ day: s.day }); JB.toast(s.label + ' · Sun over ' + fmt.lat(sun.solarDeclinationDeg(s.day, Math.floor(explorer.state.year)), 1), { icon: 'fa-sun', duration: 1600 }); });
    dayRange.addEventListener('input', () => { act(true, false); explorer.set({ day: Number(dayRange.value) }); });
    qs('#ea-reset').addEventListener('click', resetView);
    qsa('[data-zoom]').forEach((b) => b.addEventListener('click', () => globe.zoomBy(b.dataset.zoom === 'in' ? 0.7 : 1.4)));
    qs('[data-fb-close]', fallbackEl).addEventListener('click', () => { fallbackEl.hidden = true; });

    map.on('pick', (p) => { act(true, true); explorer.set({ observer: { lat: p.lat, lng: p.lng } }); JB.toast('Observation point ' + fmt.latLng(p), { icon: 'fa-location-crosshairs', duration: 1400 }); });
    globe.on('pov', (p) => { if (view === 'globe') explorer.set({ observer: p }); });
    globe.on('place', selectPlace);
    globe.on('country', (f) => selectCountry(index ? index.byFeature(f) : E.CountryIndex.normalise(f), false));
    JB.theme.onChange((mode) => globe.setTexture(mode));

    /* ------------------------------------------------------------ shortcuts */
    const sc = JB.shortcuts;
    // focused sliders / switches keep their native keys (arrows, Home/End, Space)
    const notOnControl = () => { const a = document.activeElement; return !(a && a.tagName === 'INPUT' && (a.type === 'range' || a.type === 'checkbox')); };
    sc.register({ key: 'space', when: notOnControl, label: 'Play / pause magnetic drift', run: () => timeline.toggle() });
    sc.register({ key: 'arrowright', when: notOnControl, label: 'Next year', run: () => stepYear(1) });
    sc.register({ key: 'arrowleft', when: notOnControl, label: 'Previous year', run: () => stepYear(-1) });
    sc.register({ key: 'shift+arrowright', when: notOnControl, label: 'Forward 10 years', run: () => stepYear(10) });
    sc.register({ key: 'shift+arrowleft', when: notOnControl, label: 'Back 10 years', run: () => stepYear(-10) });
    sc.register({ key: 'home', when: notOnControl, label: 'First year of the span', run: () => { timeline.pause(); act(true, true); timeline.setYear(timeline.from); } });
    sc.register({ key: 'end', when: notOnControl, label: 'Latest year (2025)', run: () => { timeline.pause(); act(true, true); timeline.setYear(timeline.to); } });
    places.list.forEach((p) => sc.register({ key: p.key, label: 'Fly to ' + p.name, run: () => selectPlace(p.id) }));
    sc.register({ key: '0', label: 'Reset view', run: resetView });
    sc.register({ key: 'v', label: 'Switch 3D globe / polar map', run: () => setView(view === 'globe' ? 'map' : 'globe') });
    sc.register({ key: 'h', label: 'Polar map: switch hemisphere', run: () => { if (view !== 'map') setView('map', true); setHemisphere(map.hemi === 'north' ? 'south' : 'north'); render(null); } });
    sc.register({ key: 's', label: 'Next season (equinox / solstice)', run: () => { const i = copy.seasons.findIndex((x) => x.id === seasonSeg.value); seasonSeg.set(copy.seasons[(i + 1) % copy.seasons.length].id); } });
    sc.register({ key: 'y', label: 'Switch timeline span (1900+ / 1590+)', run: () => setSpan(span.id === 'modern' ? 'historic' : 'modern') });
    [['r', 'rotate'], ['a', 'atmosphere'], ['b', 'borders'], ['t', 'trail'], ['c', 'circles'], ['l', 'labels'], ['g', 'graticule']].forEach(([k, name]) =>
      sc.register({ key: k, label: 'Toggle ' + LAYER_LABEL[name].toLowerCase(), run: () => setLayer(name, !layers[name], true) }));
    sc.register({ key: ['+', '='], label: 'Zoom in', run: () => globe.zoomBy(0.7) });
    sc.register({ key: '-', label: 'Zoom out', run: () => globe.zoomBy(1.4) });
    sc.register({ key: '/', label: 'Search territory', run: () => search.focus() });

    /* ------------------------------------------------------------ boot */
    setSpan(span.id, true);
    setHemisphere(store.get('hemi', 'north'), true);
    setView(store.get('view', 'globe') === 'map' ? 'map' : 'globe', true);
    render(null);

    function loadCountries() {
      E.loader.json(config.countries, config.loadTimeoutMs).then(({ value }) => {
        const features = (value && value.features) || [];
        index = new E.CountryIndex(features);
        search.setIndex(index);
        // borders are progressive enhancement: build the 177 polygon meshes once the globe is up and the page is idle
        const addBorders = () => { const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600)); idle(() => globe.setCountries(features), { timeout: 4000 }); };
        if (globeStatus === 'ready') addBorders(); else globe.once('ready', addBorders);
      }).catch(() => search.setState('error'));
    }

    function fallback(err) {
      globeStatus = 'failed';
      stage.dataset.state = 'fallback';
      loaderEl.hidden = true;
      fallbackEl.hidden = false;
      const b = qs('#ea-view [data-value="globe"]');
      b.disabled = true; b.dataset.tip = 'WebGL unavailable';
      setView('map', true);
      layerUI.el.classList.add('is-off');
      if (err) console.warn('[earth-axis] 3D globe unavailable, using the polar map:', err.message || err);
    }

    function ready() {
      globeStatus = 'ready';
      stage.dataset.state = 'ready';
      loaderEl.hidden = true;
      render(null);
      // the original intro: glide to the observation zone
      const H = places.HOME_VIEW;
      setTimeout(() => { if (view === 'globe' && !explorer.state.selected) globe.flyTo(H, H.altitude, config.introFlyMs); }, reduced ? 0 : 1000);
    }

    function startGlobe() {
      if (forceFallback) { fallback(null); loadCountries(); return; }
      // every mirror has its own timeout in the loader, so a dead CDN ends in the fallback, never a spinner
      globe.once('ready', () => { if (globeStatus === 'loading') ready(); });
      globe.start(JB.theme.get()).then(loadCountries, (err) => { fallback(err); loadCountries(); });
    }
    // the 1.8 MB library and textures load after the page itself, so first paint and `load` stay fast
    if (document.readyState === 'complete') setTimeout(startGlobe, 0);
    else window.addEventListener('load', () => setTimeout(startGlobe, 0), { once: true });

    // handle for e2e tests and the console
    E.app = { get pending() { return !!queued; }, explorer, timeline, globe, map, readouts, search, get view() { return view; }, get status() { return globeStatus; }, get layers() { return layers; }, get selectedCountry() { return selectedCountry; }, selectPlace, selectCountry, setView, setLayer, setSpan, resetView };
  });
})(globalThis.JB);
