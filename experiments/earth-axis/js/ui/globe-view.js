/**
 * GlobeView: the WebGL renderer (globe.gl, pinned). A thin adapter: it receives an
 * Explorer snapshot through render() and turns it into globe.gl layers, and it reports
 * user intent outward as events. It never computes science itself.
 *
 * Events: ready, fail(error), pov({lat,lng,altitude}), place(id), country(feature)
 */
JB.module('pg.earthAxis.GlobeView', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');
  const drift = JB.require('pg.earthAxis.drift');
  const fmt = JB.require('pg.earthAxis.format');
  const { rgba } = JB.require('pg.earthAxis.parts.GlobeViewKit');
  const GlobeViewLayers = JB.require('pg.earthAxis.parts.GlobeViewLayers');

  const LAYERS = { atmosphere: true, rotate: true, borders: true, trail: true, circles: true, graticule: false, labels: true };

  /** Mix a hex colour toward black (t = 0..1) without transparency (fat lines need opaque colours). */
  function shade(hex, t) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
    if (!m) return hex;
    const c = [m[1], m[2], m[3]].map((h) => Math.round(parseInt(h, 16) * (1 - t)).toString(16).padStart(2, '0'));
    return '#' + c.join('');
  }

  class GlobeView extends GlobeViewLayers {
    static defaults = { config: null, places: null, poles: null, reduced: false, layers: null, palette: null };
    static LAYERS = LAYERS;
    static rgba = rgba;

    init() {
      this.status = 'idle';
      this.layers = Object.assign({}, LAYERS, this.opts.layers);
      this.snap = null; this.span = null; this.selected = null;
      this.features = []; this.hoverFeature = null; this.countryFeature = null;
      this.g = null; this._rafId = 0; this._last = 0; this._suspendUntil = 0;
      this.readPalette();
    }

    /** Receive new state. Renders are coalesced to one per frame and throttled during playback. */
    render(snap, opts) {
      this.snap = snap;
      this.span = (opts && opts.span) || this.span;
      if (opts && 'selected' in opts) this.selected = opts.selected;
      if (!this.g || this._rafId) return;
      const wait = Math.max(0, 70 - (performance.now() - this._last));
      this._rafId = setTimeout(() => requestAnimationFrame(() => { this._rafId = 0; this.flush(); }), wait);
    }

    /** Rebuild the data layers from the latest snapshot. */
    flush() {
      const g = this.g, snap = this.snap;
      if (!g || !snap) return;
      this._last = performance.now();
      const P = this.palette, L = this.layers, places = this.opts.places.list;
      const pts = places.map((p) => {
        const pos = p.dynamic ? snap[p.dynamic] : p;
        const sub = p.dynamic ? 'Modelled ' + snap.yearInt + ' · ' + fmt.latLng(pos) : fmt.latLng(pos);
        return { id: p.id, name: p.name, sub, lat: pos.lat, lng: pos.lng, color: P[p.tone], r: p.id === this.selected ? 1.6 : 1.2, alt: p.id === this.selected ? 0.04 : 0.02 };
      });
      g.pointsData(pts);
      g.labelsData(L.labels ? pts : []);

      const paths = [];
      const anim = this.opts.reduced ? 0 : 5000;
      if (L.trail && this.span) {
        ['north', 'south'].forEach((h) => {
          const series = this.opts.poles[h];
          const tr = drift.trail(series, this.span.from, snap.year, snap.year - this.span.from > 200 ? 2 : 1);
          if (tr.length > 1) paths.push({ id: 'trail-' + h, points: tr.map((q) => [q.lat, q.lng]), color: [shade(P['--jb-pink'], 0.7), P['--jb-pink']], stroke: 0.35, dash: 1, gap: 0, anim: 0, label: this.tipHTML((h === 'north' ? 'North' : 'South') + ' magnetic pole drift', this.span.from + ' to ' + snap.yearInt) });
        });
        const n = snap.north;
        paths.push({ id: 'offset-n', points: geo.greatCirclePath({ lat: 90, lng: n.lng }, n, 12), color: P['--jb-text'], stroke: null, dash: 0.08, gap: 0.06, anim, label: this.tipHTML('Geographic to magnetic offset', fmt.int(n.offsetKm) + ' km') });
        const s = snap.south;
        paths.push({ id: 'offset-s', points: geo.greatCirclePath({ lat: -90, lng: s.lng }, s, 24), color: P['--jb-text'], stroke: null, dash: 0.04, gap: 0.03, anim, label: this.tipHTML('Geographic to magnetic offset', fmt.int(s.offsetKm) + ' km') });
      }
      if (L.circles) {
        const c = snap.circles;
        const circle = (id, lat, color, label, dash) => paths.push({ id, points: geo.latitudeCircle(lat, 3), color, stroke: null, dash: dash ? 0.012 : 1, gap: dash ? 0.008 : 0, anim: 0, label: this.tipHTML(label, fmt.lat(lat, 2)) });
        circle('arctic', c.polar, P['--jb-info'], 'Arctic Circle (90° − tilt)', true);
        circle('antarctic', -c.polar, P['--jb-info'], 'Antarctic Circle', true);
        circle('cancer', c.tropic, P['--jb-warning'], 'Tropic of Cancer (= tilt)', true);
        circle('capricorn', -c.tropic, P['--jb-warning'], 'Tropic of Capricorn', true);
        paths.push({ id: 'subsolar', points: geo.latitudeCircle(snap.subsolarLat, 3), color: P['--jb-warning'], stroke: 0.22, dash: 1, gap: 0, anim: 0, label: this.tipHTML('Sun overhead at noon on ' + snap.date, fmt.lat(snap.subsolarLat, 2)) });
      }
      g.pathsData(paths);
    }
  }
  return GlobeView;
});
