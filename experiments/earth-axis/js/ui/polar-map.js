/**
 * PolarMap: the 2D renderer. An azimuthal-equidistant SVG map centred on a geographic
 * pole that shows the magnetic pole's drift trail, the polar circle and the observer.
 * It is both an alternative view and the fallback when WebGL/the CDN is unavailable,
 * so it takes the same render(snapshot, opts) input as GlobeView.
 *
 * Events: pick({lat,lng}) when the map is clicked (sets the observer)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.PolarMap', function (JB) {
    const Component = JB.require('core.Component');
    const geo = JB.require('pg.earthAxis.geo');
    const drift = JB.require('pg.earthAxis.drift');
    const fmt = JB.require('pg.earthAxis.format');
    const NS = 'http://www.w3.org/2000/svg';
    const MAX_COLAT = 40;
    const S = 100; // svg units for r = 1

    const n2 = (v) => Math.round(v * 100) / 100;

    class PolarMap extends Component {
      static defaults = { poles: null, places: null };
      static MAX_COLAT = MAX_COLAT;

      init() {
        this.hemi = 'north';
        this.snap = null; this.span = null;
        this.el.innerHTML = '';
        this.svg = document.createElementNS(NS, 'svg');
        this.svg.setAttribute('viewBox', '-118 -118 236 236');
        this.svg.setAttribute('class', 'ea-map-svg');
        this.svg.setAttribute('role', 'img');
        this.el.appendChild(this.svg);
        this.hover = JB.dom.h('div', { class: 'ea-map-hover jb-mono', 'aria-hidden': 'true' });
        this.el.appendChild(this.hover);
        this.listen(this.svg, 'click', (e) => { const p = this.eventToGeo(e); if (p) this.emit('pick', p); });
        this.listen(this.svg, 'pointermove', (e) => { const p = this.eventToGeo(e); this.hover.textContent = p ? fmt.latLng(p) : ''; this.hover.classList.toggle('on', !!p); });
        this.listen(this.svg, 'pointerleave', () => this.hover.classList.remove('on'));
        this.drawStatic();
      }

      setHemisphere(h) {
        if (h !== 'north' && h !== 'south') return;
        if (h === this.hemi) return;
        this.hemi = h;
        this.drawStatic();
        if (this.snap) this.render(this.snap);
      }

      xy(p) { const q = geo.polarProject(p, this.hemi, MAX_COLAT); return { x: n2(q.x * S), y: n2(q.y * S), r: q.r }; }

      eventToGeo(e) {
        const pt = this.svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const m = this.svg.getScreenCTM();
        if (!m) return null;
        const loc = pt.matrixTransform(m.inverse());
        const x = loc.x / S, y = loc.y / S;
        if (Math.hypot(x, y) > 1) return null;
        return geo.polarUnproject(x, y, this.hemi, MAX_COLAT);
      }

      el$(tag, attrs, parent) {
        const e = document.createElementNS(NS, tag);
        Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
        (parent || this.svg).appendChild(e);
        return e;
      }

      drawStatic() {
        this.svg.innerHTML = '';
        const sgn = this.hemi === 'south' ? -1 : 1;
        this.el$('circle', { cx: 0, cy: 0, r: S, class: 'ea-map-disc' });
        const grid = this.el$('g', { class: 'ea-map-grid' });
        [10, 20, 30].forEach((c) => {
          this.el$('circle', { cx: 0, cy: 0, r: (c / MAX_COLAT) * S }, grid);
          const t = this.el$('text', { x: 2, y: -(c / MAX_COLAT) * S - 2, class: 'ea-map-lbl' }, grid);
          t.textContent = (90 - c) + '°' + (sgn > 0 ? 'N' : 'S');
        });
        for (let l = -150; l <= 180; l += 30) {
          const a = this.xy({ lat: sgn * (90 - MAX_COLAT), lng: l });
          this.el$('line', { x1: 0, y1: 0, x2: a.x, y2: a.y }, grid);
          const lab = this.xy({ lat: sgn * (90 - MAX_COLAT - 4.5), lng: l });
          const t = this.el$('text', { x: lab.x, y: lab.y, class: 'ea-map-lbl mer', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, grid);
          t.textContent = l === 0 ? '0°' : l === 180 ? '180°' : Math.abs(l) + '°' + (l > 0 ? 'E' : 'W');
        }
        this.circleEl = this.el$('circle', { cx: 0, cy: 0, r: 0, class: 'ea-map-polar' });
        this.dyn = this.el$('g', {});
        // geographic pole: fixed, at the centre
        const gp = this.el$('g', { class: 'ea-map-geo' });
        this.el$('circle', { cx: 0, cy: 0, r: 3.2 }, gp);
        this.el$('line', { x1: -7, y1: 0, x2: 7, y2: 0 }, gp);
        this.el$('line', { x1: 0, y1: -7, x2: 0, y2: 7 }, gp);
        const t = this.el$('text', { x: 6, y: 12, class: 'ea-map-tag geo' }, gp);
        t.textContent = 'Geographic ' + (sgn > 0 ? 'N' : 'S');
      }

      render(snap, opts) {
        this.snap = snap;
        if (opts && opts.span) this.span = opts.span;
        const span = this.span || { from: this.opts.poles.FROM, to: this.opts.poles.TO };
        const h = this.hemi, sgn = h === 'south' ? -1 : 1;
        const series = this.opts.poles[h];
        this.circleEl.setAttribute('r', n2(((90 - snap.circles.polar) / MAX_COLAT) * S));

        const g = this.dyn;
        g.innerHTML = '';
        // drift trail, faint for the past, bright for the recent
        const pts = drift.trail(series, span.from, snap.year, 1).map((p) => this.xy(p));
        if (pts.length > 1) {
          this.el$('polyline', { points: pts.map((p) => p.x + ',' + p.y).join(' '), class: 'ea-map-trail' }, g);
        }
        // milestone dots every 25 years (labels every 50)
        for (let y = Math.ceil(span.from / 25) * 25; y <= snap.year; y += 25) {
          const p = this.xy(drift.poleAt(series, y));
          this.el$('circle', { cx: p.x, cy: p.y, r: 1.6, class: 'ea-map-tick' }, g);
          if (y % 50 === 0) { const t = this.el$('text', { x: p.x + 3, y: p.y - 3, class: 'ea-map-year' }, g); t.textContent = y; }
        }
        // offset line geographic -> magnetic
        const mag = snap[h];
        const m = this.xy(mag);
        this.el$('line', { x1: 0, y1: 0, x2: m.x, y2: m.y, class: 'ea-map-offset' }, g);
        const halo = this.el$('circle', { cx: m.x, cy: m.y, r: 7, class: 'ea-map-mag-halo' }, g);
        halo.style.transformOrigin = m.x + 'px ' + m.y + 'px';
        this.el$('circle', { cx: m.x, cy: m.y, r: 3.6, class: 'ea-map-mag' }, g);
        const mt = this.el$('text', { x: m.x + 7, y: m.y + 3, class: 'ea-map-tag mag' }, g);
        mt.textContent = 'Magnetic ' + (sgn > 0 ? 'N' : 'S') + ' ' + snap.yearInt;

        // observer (green); clamp to the rim with an arrow when it is off the map
        const o = snap.observer;
        const op = this.xy(o);
        const off = op.r > 1;
        const k = off ? 1 / op.r : 1;
        const ox = n2(op.x * k), oy = n2(op.y * k);
        this.el$('circle', { cx: ox, cy: oy, r: off ? 2.6 : 3.4, class: 'ea-map-obs' + (off ? ' off' : '') }, g);
        const ot = this.el$('text', { x: ox, y: oy + (oy > 0 ? 11 : -6), class: 'ea-map-tag obs', 'text-anchor': 'middle' }, g);
        ot.textContent = off ? 'View ' + fmt.lat(o.lat) + ' (off map)' : 'View';

        this.svg.setAttribute('aria-label', 'Polar map of the ' + h + 'ern hemisphere: the ' + h + ' magnetic pole in ' + snap.yearInt + ' is at ' + fmt.latLng(mag) + ', ' + fmt.int(mag.offsetKm) + ' km from the geographic pole. Click the map to move the observation point.');
      }
    }
    return PolarMap;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
