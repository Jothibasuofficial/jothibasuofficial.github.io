/** Textures, layers and countries. */
JB.module('pg.earthAxis.parts.GlobeViewLayers', (JB) => {
  const loader = JB.require('pg.earthAxis.loader');
  const { rgba } = JB.require('pg.earthAxis.parts.GlobeViewKit');
  const GlobeViewCamera = JB.require('pg.earthAxis.parts.GlobeViewCamera');

  class GlobeViewLayers extends GlobeViewCamera {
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
  }

  return GlobeViewLayers;
});
