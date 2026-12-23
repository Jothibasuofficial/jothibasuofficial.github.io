/** Loading globe.gl and building the globe. */
JB.module('pg.earthAxis.parts.GlobeViewStart', (JB) => {
  const Component = JB.require('core.Component');
  const geo = JB.require('pg.earthAxis.geo');
  const { rgba } = JB.require('pg.earthAxis.parts.GlobeViewKit');

  const TOKENS = ['--jb-blue', '--jb-pink', '--jb-success', '--jb-warning', '--jb-info', '--jb-text', '--jb-muted'];

  class GlobeViewStart extends Component {
    /** Colours come from design tokens on the (always dark) stage. */
    readPalette() {
      const cs = getComputedStyle(this.opts.paletteFrom || this.el);
      const v = (k) => cs.getPropertyValue(k).trim();
      const P = {};
      TOKENS.forEach((k) => { P[k] = v(k); });
      this.palette = P;
      return P;
    }

    build(surface, bump, sky) {
      const P = this.palette, o = this.opts, L = this.layers;
      const g = new window.Globe(this.el, { animateIn: !o.reduced, waitForGlobeReady: true, rendererConfig: { antialias: true, alpha: true } });
      this.g = g;
      g.width(this.el.clientWidth || 600).height(this.el.clientHeight || 400)
        .backgroundColor('rgba(0,0,0,0)')
        .globeImageUrl(surface)
        .showAtmosphere(L.atmosphere).atmosphereColor(P['--jb-info'] || 'lightskyblue').atmosphereAltitude(0.17)
        .showGraticules(L.graticule)
        // points of interest (geographic, magnetic, observation zone)
        .pointLat('lat').pointLng('lng').pointColor('color').pointAltitude('alt').pointRadius('r')
        .pointsMerge(false).pointsTransitionDuration(0)
        .pointLabel((d) => this.tipHTML(d.name, d.sub))
        .onPointClick((d) => this.emit('place', d.id))
        .onPointHover((d) => { this.el.style.cursor = d ? 'pointer' : ''; })
        .labelLat('lat').labelLng('lng').labelText('name').labelColor('color').labelSize(1.5).labelDotRadius(0.5)
        .labelAltitude(0.012).labelResolution(2).labelsTransitionDuration(0)
        .onLabelClick((d) => this.emit('place', d.id))
        // drift trails, tilt circles, offset arcs
        .pathPoints('points').pathColor('color').pathStroke('stroke').pathLabel('label')
        .pathDashLength('dash').pathDashGap('gap').pathDashAnimateTime('anim').pathTransitionDuration(0)
        // selection pulses
        .ringColor((d) => (t) => rgba(d.color, Math.max(0, 1 - t)))
        .ringMaxRadius('max').ringPropagationSpeed('speed').ringRepeatPeriod('period')
        // countries
        .polygonSideColor(() => 'rgba(0,0,0,0)')
        .polygonsTransitionDuration(o.reduced ? 0 : 300)
        .polygonLabel((d) => { const p = d.properties || {}; return this.tipHTML(p.ADMIN || p.NAME || p.name, [p.ISO_A3 !== '-99' ? p.ISO_A3 : p.ADM0_A3, p.CONTINENT].filter(Boolean).join(' · ') + ' · click for insight'); })
        .onPolygonClick((d) => this.emit('country', d))
        .onPolygonHover((d) => { this.hoverFeature = d || null; this.el.style.cursor = d ? 'pointer' : ''; this.paintCountries(); })
        .onGlobeReady(() => { this.status = 'ready'; this.emit('ready', g); });
      if (bump) g.bumpImageUrl(bump);
      if (sky) g.backgroundImageUrl(sky);
      this.paintCountries();

      const controls = g.controls();
      controls.autoRotate = L.rotate && !o.reduced;
      controls.autoRotateSpeed = o.config.autoRotateSpeed;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      if (L.rotate && o.reduced) this.layers.rotate = false;

      // follow the container size
      if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(() => this.resize())).observe(this.el);
      // a user drag/zoom ends any temporary auto-rotate suspension
      this.listen(this.el, 'pointerdown', () => { this._suspendUntil = 0; });

      // point-of-view polling: cheap, and also catches programmatic fly-tos
      let acc = 0, last = '';
      this.every((dt) => {
        if (!this.g || this.hidden) return;
        acc += dt;
        if (acc < 0.1) return;
        acc = 0;
        const p = g.pointOfView();
        const key = p.lat.toFixed(2) + ',' + p.lng.toFixed(2) + ',' + p.altitude.toFixed(2);
        if (key !== last) { last = key; this.emit('pov', { lat: p.lat, lng: geo.normLng(p.lng), altitude: p.altitude }); }
        const c = g.controls();
        const want = this.layers.rotate && Date.now() > this._suspendUntil;
        if (c.autoRotate !== want) c.autoRotate = want;
      });
      this.addCleanup(() => { try { g.pauseAnimation(); if (g._destructor) g._destructor(); } catch (e) { /* ignore */ } this.g = null; });
      if (this.snap) this.flush();
    }
  }

  return GlobeViewStart;
});
