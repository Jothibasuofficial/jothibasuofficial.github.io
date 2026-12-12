/**
 * Earth Axis Explorer: side-panel views.
 *   PlaceList     the poles & places buttons (emits 'select'(id))
 *   InfoCard      "Geographic Extremes": description + live numbers for the selection
 *   CountryCard   "Territory Insight" for a clicked or searched country
 *   LayerSwitches globe layer toggles (emits 'toggle'({ name, on }))
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.panels', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, replay } = JB.require('dom');
    const fmt = JB.require('pg.earthAxis.format');
    const geo = JB.require('pg.earthAxis.geo');

    const posOf = (p, snap) => (p.dynamic ? snap[p.dynamic] : p);

    class PlaceList extends Component {
      static defaults = { places: null };
      init() {
        this.el.innerHTML = this.opts.places.list.map((p) =>
          '<li><button type="button" class="ea-place" data-place="' + p.id + '" aria-pressed="false" style="--c: var(' + p.tone + ')">' +
            '<span class="ea-place-ic"><i class="fa-solid ' + p.icon + '" aria-hidden="true"></i></span>' +
            '<span class="ea-place-txt"><b>' + esc(p.name) + '</b><small data-sub></small></span>' +
            '<kbd class="jb-kbd" aria-hidden="true">' + p.key + '</kbd>' +
          '</button></li>').join('');
        this.listen(this.el, 'click', '[data-place]', (e, b) => this.emit('select', b.dataset.place));
      }
      setSelected(id) { this.el.querySelectorAll('[data-place]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === id))); }
      update(snap) {
        this.opts.places.list.forEach((p) => {
          const s = this.el.querySelector('[data-place="' + p.id + '"] [data-sub]');
          const pos = posOf(p, snap);
          s.textContent = fmt.latLng(pos) + (p.dynamic ? ' · ' + snap.yearInt : '');
        });
      }
    }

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

    class CountryCard extends Component {
      init() { this.country = null; this.el.hidden = true; }
      render(c, snap) {
        const changed = c !== this.country;
        this.country = c;
        this.el.hidden = !c;
        if (!c) return;
        const body = this.el.querySelector('[data-country]');
        const row = (icon, k, v) => '<div><dt><i class="fa-solid ' + icon + '" aria-hidden="true"></i> ' + k + '</dt><dd>' + v + '</dd></div>';
        body.innerHTML = '<dl class="ea-kv">' +
          row('fa-earth-asia', 'Territory', '<b data-country-name>' + esc(c.name) + '</b>') +
          row('fa-fingerprint', 'ISO ID', '<span class="jb-mono" data-country-iso>' + esc(c.iso) + '</span>') +
          (c.continent ? row('fa-map', 'Region', esc(c.subregion ? c.continent + ' · ' + c.subregion : c.continent)) : '') +
          (c.population ? row('fa-people-group', 'Population', '<span class="jb-mono">' + fmt.int(c.population) + '</span>') : '') +
          row('fa-location-crosshairs', 'Label point', '<span class="jb-mono">' + fmt.latLng(c.center) + '</span>') +
          (snap ? row('fa-compass', 'To magnetic N, ' + snap.yearInt, '<span class="jb-mono">' + fmt.int(geo.greatCircleKm(c.center, snap.north)) + ' km</span>') : '') +
          '</dl>';
        if (changed) replay(this.el, 'jb-anim-rise');
      }
    }

    class LayerSwitches extends Component {
      init() {
        this.inputs = {};
        this.el.querySelectorAll('input[data-layer]').forEach((i) => { this.inputs[i.dataset.layer] = i; });
        this.listen(this.el, 'change', 'input[data-layer]', (e, i) => this.emit('toggle', { name: i.dataset.layer, on: i.checked }));
      }
      set(name, on) { const i = this.inputs[name]; if (i) i.checked = !!on; }
      get(name) { const i = this.inputs[name]; return !!(i && i.checked); }
    }

    return { PlaceList, InfoCard, CountryCard, LayerSwitches };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
