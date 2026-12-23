/** Moving the camera. */
JB.module('pg.earthAxis.parts.GlobeViewCamera', (JB) => {
  const GlobeViewLoad = JB.require('pg.earthAxis.parts.GlobeViewLoad');

  class GlobeViewCamera extends GlobeViewLoad {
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
  }

  return GlobeViewCamera;
});
