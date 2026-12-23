/**
 * Earth Axis Explorer: the application state and every derived number the UI shows.
 * DOM-free. Views subscribe to 'change' and render `snapshot()`; nothing here knows
 * whether the renderer is a WebGL globe or the 2D polar map.
 *
 *   const ex = new Explorer({ poles, places, config });
 *   ex.on('change', ({ changed, state }) => ...);
 *   ex.set({ year: 1990, observer: { lat: 60, lng: 10, altitude: 2 } });
 *   ex.snapshot()   // { year, obliquity, subsolarLat, north: {...}, observer: {...}, ... }
 */
JB.module('pg.earthAxis.Explorer', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');
  const drift = JB.require('pg.earthAxis.drift');
  const ExplorerSnapshot = JB.require('pg.earthAxis.parts.ExplorerSnapshot');

  const KEYS = ['year', 'day', 'observer', 'selected', 'country'];
  const samePoint = (a, b) => a && b && Math.abs(a.lat - b.lat) < 1e-9 && Math.abs(a.lng - b.lng) < 1e-9 && Math.abs((a.altitude || 0) - (b.altitude || 0)) < 1e-9;

  class Explorer extends ExplorerSnapshot {
    constructor(opts) {
      super();
      const o = opts || {};
      this.poles = o.poles; this.places = o.places; this.config = o.config || {};
      this.R = this.config.EARTH_RADIUS_KM || geo.R_KM;
      this.eqSpeed = this.config.EQUATORIAL_SPEED_KMH || 1670;
      const home = (this.places && this.places.HOME_VIEW) || { lat: 0, lng: 0, altitude: 2 };
      this.state = {
        year: o.year != null ? o.year : this.poles.TO,
        day: o.day != null ? o.day : 172,
        observer: Object.assign({}, o.observer || home),
        selected: null,
        country: null,
      };
      this._early = drift.averageSpeedKmPerYear(this.poles.north, 1900, 1970, this.R);
    }

    /** Apply a partial update; emits 'change' with the list of keys that really changed. */
    set(patch) {
      const changed = [];
      KEYS.forEach((k) => {
        if (!patch || !(k in patch)) return;
        let v = patch[k];
        if (k === 'year') v = Math.max(this.poles.FROM, Math.min(this.poles.TO, Number(v)));
        if (k === 'day') v = Math.max(1, Math.min(365, Math.round(Number(v))));
        if (k === 'observer') {
          v = { lat: Math.max(-90, Math.min(90, v.lat)), lng: geo.normLng(v.lng), altitude: v.altitude == null ? this.state.observer.altitude : v.altitude };
          if (samePoint(v, this.state.observer)) return;
        } else if (v === this.state[k]) return;
        this.state[k] = v;
        changed.push(k);
      });
      if (changed.length) this.emit('change', { changed, state: this.state });
      return changed;
    }
  }
  Explorer.KEYS = KEYS;
  return Explorer;
});
