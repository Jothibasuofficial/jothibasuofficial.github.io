/** Choosing places and countries. */
JB.module('pg.earthAxis.main.places', (JB) => (app) => {
  const E = JB.pg.earthAxis;
  const { places, config } = E;
  Object.assign(app, { selectPlace, selectCountry, resetView });

  /* ------------------------------------------------------------ actions */
  const act = app.act = (animate, pop) => { app.fx = { animate, pop }; };

  function selectPlace(id) {
    const place = places.byId(id);
    if (!place) return;
    act(true, true);
    app.explorer.set({ selected: id });
    app.placeList.setSelected(id);
    JB.smallScreen.show(document.getElementById('ea-stage'));
    const pos = app.explorer.placePosition(place);
    if (app.view === 'globe' && app.globeStatus === 'ready') {
      app.globe.flyTo(pos, places.FOCUS_ALTITUDE, config.flyMs);
      app.globe.pulse(pos, app.globe.palette[place.tone]);
    } else {
      const hemi = pos.lat >= 0 ? 'north' : 'south';
      if (app.map.hemi !== hemi) app.setHemisphere(hemi, true);
      act(true, true);
      app.explorer.set({ observer: { lat: pos.lat, lng: pos.lng } });
    }
    JB.toast(place.name, { icon: place.type === 'mag' ? 'fa-magnet' : 'fa-location-crosshairs', duration: 1600 });
  }

  function selectCountry(c, fromSearch) {
    if (!c) return;
    app.selectedCountry = c;
    app.countryCard.render(c, app.explorer.snapshot());
    app.globe.selectCountry(c.feature);
    if (app.view === 'globe' && app.globeStatus === 'ready') app.globe.flyTo(c.center, places.FOCUS_ALTITUDE, fromSearch ? config.searchFlyMs : config.flyMs);
    else { act(true, true); app.explorer.set({ observer: { lat: c.center.lat, lng: c.center.lng } }); }
    JB.toast(c.name + ' · ' + c.iso, { icon: 'fa-earth-asia', duration: 1600 });
  }

  function resetView() {
    app.explorer.set({ selected: null });
    app.placeList.setSelected(null);
    app.selectedCountry = null; app.countryCard.render(null); app.globe.selectCountry(null);
    const H = places.HOME_VIEW;
    if (app.view === 'globe' && app.globeStatus === 'ready') app.globe.flyTo(H, H.altitude, config.flyMs);
    else { if (app.map.hemi !== 'north') app.setHemisphere('north', true); act(true, true); app.explorer.set({ observer: { lat: H.lat, lng: H.lng, altitude: H.altitude } }); }
    JB.toast('View reset to the observation zone', { icon: 'fa-house' });
  }
});
