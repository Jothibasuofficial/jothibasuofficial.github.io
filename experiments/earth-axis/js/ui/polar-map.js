/**
 * PolarMap: the 2D renderer. An azimuthal-equidistant SVG map centred on a geographic
 * pole that shows the magnetic pole's drift trail, the polar circle and the observer.
 * It is both an alternative view and the fallback when WebGL/the CDN is unavailable,
 * so it takes the same render(snapshot, opts) input as GlobeView.
 *
 * Events: pick({lat,lng}) when the map is clicked (sets the observer)
 */
JB.module('pg.earthAxis.PolarMap', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');
  const fmt = JB.require('pg.earthAxis.format');
  const { NS, MAX_COLAT, S, n2 } = JB.require('pg.earthAxis.parts.PolarMapKit');
  const PolarMapDraw = JB.require('pg.earthAxis.parts.PolarMapDraw');

  class PolarMap extends PolarMapDraw {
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
  }
  return PolarMap;
});
