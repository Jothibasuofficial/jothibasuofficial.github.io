/** What the chosen place is. */
JB.module('pg.earthAxis.parts.PanelsInfo', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');
  const fmt = JB.require('pg.earthAxis.format');
  const geo = JB.require('pg.earthAxis.geo');
  const { posOf } = JB.require('pg.earthAxis.parts.PanelsKit');

  class InfoCard extends Component {
    static defaults = { places: null, prompt: '' };
    init() { this.place = null; this.render(null, null); }
    render(place, snap, opts) {
      const changed = place !== this.place;
      this.place = place;
      if (!place) {
        this.el.innerHTML = '<p class="ea-fact">' + esc(this.opts.prompt) + '</p>';
        return;
      }
      const pos = posOf(place, snap);
      let live = '';
      if (place.dynamic) {
        const h = snap[place.dynamic];
        live = '<dl class="ea-kv">' +
          '<div><dt>Modelled position, ' + snap.yearInt + '</dt><dd class="jb-mono">' + fmt.latLng(h, 2) + '</dd></div>' +
          '<div><dt>From the geographic pole</dt><dd class="jb-mono">' + fmt.int(h.offsetKm) + ' km</dd></div>' +
          '<div><dt>Drift speed</dt><dd class="jb-mono">' + fmt.fixed(h.speed, 1) + ' km/yr</dd></div>' +
          '<div><dt>2005 survey reference</dt><dd class="jb-mono">' + fmt.latLng(place.survey2005) + '</dd></div></dl>';
      } else if (place.type === 'geo') {
        const h = place.lat > 0 ? snap.north : snap.south;
        live = '<dl class="ea-kv"><div><dt>Coordinates</dt><dd class="jb-mono">' + fmt.lat(place.lat, 0) + '</dd></div>' +
          '<div><dt>Magnetic pole offset, ' + snap.yearInt + '</dt><dd class="jb-mono">' + fmt.int(h.offsetKm) + ' km</dd></div>' +
          '<div><dt>Sun on ' + esc(snap.date) + '</dt><dd>' + (Math.sign(place.lat) === Math.sign(snap.subsolarLat) ? 'Up all day (midnight sun)' : 'Below the horizon (polar night)') + '</dd></div></dl>';
      } else {
        const decl = geo.declinationApprox(pos, snap.north);
        live = '<dl class="ea-kv"><div><dt>Coordinates</dt><dd class="jb-mono">' + fmt.latLng(pos, 4) + '</dd></div>' +
          '<div><dt>To magnetic north, ' + snap.yearInt + '</dt><dd class="jb-mono">' + fmt.int(geo.greatCircleKm(pos, snap.north)) + ' km</dd></div>' +
          '<div><dt>Approx. declination</dt><dd class="jb-mono">' + fmt.bearing(decl) + '</dd></div></dl>';
      }
      this.el.innerHTML =
        '<div class="ea-info-head" style="--c: var(' + place.tone + ')"><span class="ea-place-ic"><i class="fa-solid ' + place.icon + '" aria-hidden="true"></i></span><strong data-info-title>' + esc(place.name) + '</strong></div>' +
        '<p class="ea-fact">' + esc(place.desc) + '</p>' + live;
      if (changed && !(opts && opts.quiet)) replay(this.el, 'jb-anim-rise');
    }
  }

  return { InfoCard };
});
