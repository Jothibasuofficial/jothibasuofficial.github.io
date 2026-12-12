/**
 * GlobeView: the WebGL renderer (globe.gl, pinned). A thin adapter: it receives an
 * Explorer snapshot through render() and turns it into globe.gl layers, and it reports
 * user intent outward as events. It never computes science itself.
 *
 * Events: ready, fail(error), pov({lat,lng,altitude}), place(id), country(feature)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.GlobeView', function (JB) {
    const Component = JB.require('core.Component');
    const { esc } = JB.require('dom');
    const loader = JB.require('pg.earthAxis.loader');
    const geo = JB.require('pg.earthAxis.geo');
    const drift = JB.require('pg.earthAxis.drift');
    const fmt = JB.require('pg.earthAxis.format');

    const TOKENS = ['--jb-blue', '--jb-pink', '--jb-success', '--jb-warning', '--jb-info', '--jb-text', '--jb-muted'];
    const LAYERS = { atmosphere: true, rotate: true, borders: true, trail: true, circles: true, graticule: false, labels: true };

    /** "#ff52bd" -> "rgba(255,82,189,a)" (tokens are hex). */
    function rgba(hex, a) {
      const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
      if (!m) return hex;
      return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')';
    }
    /** Mix a hex colour toward black (t = 0..1) without transparency (fat lines need opaque colours). */
    function shade(hex, t) {
      const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
      if (!m) return hex;
      const c = [m[1], m[2], m[3]].map((h) => Math.round(parseInt(h, 16) * (1 - t)).toString(16).padStart(2, '0'));
      return '#' + c.join('');
    }

    class GlobeView extends Component {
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

      /** Colours come from design tokens on the (always dark) stage. */
      readPalette() {
        const cs = getComputedStyle(this.opts.paletteFrom || this.el);
        const v = (k) => cs.getPropertyValue(k).trim();
        const P = {};
        TOKENS.forEach((k) => { P[k] = v(k); });
        this.palette = P;
        return P;
      }

      /** Check WebGL, load the pinned library + textures, then build the scene. */
      async start(theme) {
        const { config } = this.opts;
        this.status = 'loading';
        if (!loader.hasWebGL()) throw new Error('WebGL is not available in this browser');
        await loader.script(config.libs.globe, () => (typeof window.Globe === 'function' ? window.Globe : null), config.loadTimeoutMs);
        const T = config.textures;
        const [surface, bump, sky] = await Promise.all([
          loader.image(theme === 'dark' ? T.night : T.day, config.loadTimeoutMs),
          loader.image(T.bump, config.loadTimeoutMs).catch(() => null),
          loader.image(T.sky, config.loadTimeoutMs).catch(() => null),
        ]);
        if (!this.mounted) return null;
        this.build(surface, bump, sky);
        return this.g;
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

      tipHTML(title, sub) {
        return '<div class="ea-gtip"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
      }

      resize() {
        if (!this.g) return;
        const w = this.el.clientWidth, h = this.el.clientHeight;
        if (w && h) this.g.width(w).height(h);
      }

      /** Hide/show (e.g. while the polar map is in front): pauses the render loop. */
      setHidden(hidden) {
        this.hidden = hidden;
        if (!this.g) return;
        if (hidden) this.g.pauseAnimation(); else { this.g.resumeAnimation(); this.resize(); }
      }

      pov() { return this.g ? this.g.pointOfView() : null; }

      /** Smooth camera flight. Auto-rotation waits until the flight (plus a pause to read) is over. */
      flyTo(p, altitude, ms) {
        if (!this.g) return;
        const dur = this.opts.reduced ? 0 : ms == null ? this.opts.config.flyMs : ms;
        this._suspendUntil = Date.now() + dur + 6000;
        this.g.controls().autoRotate = false;
        this.g.pointOfView({ lat: Math.max(-89.4, Math.min(89.4, p.lat)), lng: p.lng, altitude: altitude == null ? this.g.pointOfView().altitude : altitude }, dur);
      }

      zoomBy(factor) {
        if (!this.g) return;
        const p = this.g.pointOfView();
        this.g.pointOfView({ altitude: Math.max(0.35, Math.min(6, p.altitude * factor)) }, this.opts.reduced ? 0 : 450);
      }

      pulse(p, color) {
        if (!this.g || this.opts.reduced) return;
        this.g.ringsData([{ lat: p.lat, lng: p.lng, color: color || this.palette['--jb-pink'], max: 7, speed: 4, period: 650 }]);
        clearTimeout(this._pulseT);
        this._pulseT = this.later(() => this.g && this.g.ringsData([]), 2400);
      }

      setTexture(theme) {
        if (!this.g) return Promise.resolve(null);
        const T = this.opts.config.textures;
        return loader.image(theme === 'dark' ? T.night : T.day, this.opts.config.loadTimeoutMs).then((url) => { if (this.g) this.g.globeImageUrl(url); return url; }).catch(() => null);
      }

      setLayer(name, on) {
        this.layers[name] = !!on;
        if (!this.g) return;
        if (name === 'atmosphere') this.g.showAtmosphere(!!on);
        else if (name === 'graticule') this.g.showGraticules(!!on);
        else if (name === 'rotate') { this._suspendUntil = 0; this.g.controls().autoRotate = !!on; }
        else if (name === 'borders') this.g.polygonsData(on ? this.features : []);
        else this.flush();
      }

      setCountries(features) { this.features = features || []; if (this.g) this.g.polygonsData(this.layers.borders ? this.features : []); }
      selectCountry(feature) { this.countryFeature = feature || null; this.paintCountries(); }

      paintCountries() {
        if (!this.g) return;
        const P = this.palette, hov = this.hoverFeature, sel = this.countryFeature;
        this.g.polygonCapColor((d) => (d === sel ? rgba(P['--jb-pink'], 0.32) : d === hov ? rgba(P['--jb-blue'], 0.3) : rgba(P['--jb-blue'], 0.1)))
          .polygonStrokeColor((d) => (d === sel ? rgba(P['--jb-pink'], 0.9) : d === hov ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.1)'))
          .polygonAltitude((d) => (d === sel ? 0.016 : d === hov ? 0.012 : 0.006));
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
