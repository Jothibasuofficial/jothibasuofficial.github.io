/** Drawing the current moment. */
JB.module('pg.earthAxis.main.render', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { qs, esc } = JB.dom;
  const { places, copy, sun } = E;
  const fmt = E.format;
  Object.assign(app, { schedule, render });

  app.km = (v) => fmt.int(Math.abs(v)) + ' km';

  /* ------------------------------------------------------------ render */
  const selectedPlace = () => places.byId(app.explorer.state.selected);
  function schedule(changed) {
    const flags = { animate: app.fx.animate, pop: app.fx.pop, changed: new Set(changed) };
    app.fx = { animate: false, pop: false };
    if (app.queued) { flags.changed.forEach((c) => app.queued.changed.add(c)); app.queued.animate = app.queued.animate || flags.animate; app.queued.pop = app.queued.pop || flags.pop; }
    else app.queued = flags;
    // discrete user actions answer immediately; continuous updates (camera, playback) coalesce per frame
    if (flags.pop) { const q = app.queued; app.queued = null; render(q); return; }
    if (app.queued === flags) requestAnimationFrame(() => { const q = app.queued; app.queued = null; if (q) render(q); });
  }

  function render(q) {
    const snap = app.explorer.snapshot();
    const o = snap.observer;
    const all = !q || !q.changed.size;
    const time = all || q.changed.has('year') || q.changed.has('day') || q.changed.has('selected');
    const anim = { animate: !!(q && q.animate), pop: !!(q && q.pop) };

    app.readouts.update({ distN: o.distGeoN, speed: o.speedKmh, distMag: o.distMagN, decl: o.declination, daylight: o.daylightHours, noon: o.noonElevation }, anim);
    app.coord.textContent = fmt.hud(o);
    const kind = o.phenomenon, ph = copy.phenomena[kind];
    const badge = qs('[data-phenom-badge]', app.phenom);
    badge.className = 'jb-badge ' + (kind === 'polar-day' ? 'new' : kind === 'polar-night' ? 'accent' : '');
    badge.innerHTML = '<i class="fa-solid ' + ph.icon + '" aria-hidden="true"></i> <span>' + esc(ph.label) + '</span>';
    qs('[data-phenom-text]', app.phenom).textContent = ph.text;
    if (app.phenom.dataset.kind && app.phenom.dataset.kind !== kind) JB.dom.replay(badge, 'ea-pop');
    app.phenom.dataset.kind = kind;
    app.tilt.render(snap);
    if (app.view === 'map') app.map.render(snap, { span: app.span });

    if (time) {
      app.readouts.update({
        yearBadge: snap.yearInt, nPos: fmt.latLng(snap.north), sPos: fmt.latLng(snap.south),
        nOff: snap.north.offsetKm, sOff: snap.south.offsetKm, nSpeed: snap.north.speed, sSpeed: snap.south.speed,
        obliquity: snap.obliquity, subsolar: snap.subsolarLat, polar: snap.circles.polar, dateBadge: snap.date,
      }, anim);
      qs('[data-hud="year"]').textContent = snap.yearInt;
      qs('[data-hud="pole"]').textContent = 'NMP ' + fmt.latLng(snap.north) + ' · ' + fmt.int(snap.north.offsetKm) + ' km off';
      qs('#ea-drift-text').textContent = app.explorer.driftText(copy.cards.drift.template, snap);
      app.placeList.update(snap);
      app.info.render(selectedPlace(), snap, { quiet: !(q && q.changed.has('selected')) });
      if (app.selectedCountry) app.countryCard.render(app.selectedCountry, snap);
      app.spark.mark(snap.year, snap.north.speed);
      app.dayOut.textContent = snap.date;
      if (Number(app.dayRange.value) !== snap.day) app.dayRange.value = snap.day;
      app.dayRange.style.setProperty('--fill', ((snap.day - 1) / 364 * 100).toFixed(2) + '%');
      const preset = sun.nearestPreset(copy.seasons, snap.day, 1);
      app.seasonSeg.set(preset ? preset.id : null, true);
      app.globe.render(snap, { span: app.span, selected: app.explorer.state.selected });
    }
  }
});
