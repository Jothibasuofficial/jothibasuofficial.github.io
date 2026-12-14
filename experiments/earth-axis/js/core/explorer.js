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
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.Explorer', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const geo = JB.require('pg.earthAxis.geo');
    const drift = JB.require('pg.earthAxis.drift');
    const sun = JB.require('pg.earthAxis.sun');

    const KEYS = ['year', 'day', 'observer', 'selected', 'country'];
    const samePoint = (a, b) => a && b && Math.abs(a.lat - b.lat) < 1e-9 && Math.abs(a.lng - b.lng) < 1e-9 && Math.abs((a.altitude || 0) - (b.altitude || 0)) < 1e-9;

    class Explorer extends Emitter {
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

      /** Position of a place for the current (or given) year; magnetic poles move with time. */
      placePosition(place, year) {
        const p = typeof place === 'string' ? this.places.byId(place) : place;
        if (!p) return null;
        if (p.dynamic) { const q = drift.poleAt(this.poles[p.dynamic], year == null ? this.state.year : year); return { lat: q.lat, lng: q.lng }; }
        return { lat: p.lat, lng: p.lng };
      }

      /** Everything the readouts need, computed from the current state. */
      snapshot() {
        const s = this.state, R = this.R;
        const nPos = drift.poleAt(this.poles.north, s.year);
        const sPos = drift.poleAt(this.poles.south, s.year);
        const obliquity = sun.obliquityDeg(s.year);
        const decl = sun.solarDeclinationDeg(s.day, Math.floor(s.year));
        const o = s.observer;
        const light = sun.daylight(o.lat, decl);
        return {
          year: s.year,
          yearInt: Math.round(s.year),
          day: s.day,
          date: sun.dateLabel(s.day), // day-of-year is labelled on a common (non-leap) calendar so presets read the same every year
          obliquity,
          subsolarLat: decl,
          circles: sun.circles(obliquity),
          midnightSunLat: sun.midnightSunLatitude(decl),
          early: this._early,
          north: { lat: nPos.lat, lng: nPos.lng, offsetKm: drift.offsetFromGeoKm(this.poles.north, s.year, R), speed: drift.speedKmPerYear(this.poles.north, s.year, R), colatDeg: 90 - nPos.lat },
          south: { lat: sPos.lat, lng: sPos.lng, offsetKm: drift.offsetFromGeoKm(this.poles.south, s.year, R), speed: drift.speedKmPerYear(this.poles.south, s.year, R), colatDeg: 90 + sPos.lat },
          observer: {
            lat: o.lat, lng: o.lng, altitude: o.altitude,
            distGeoN: geo.greatCircleKm(o, { lat: 90, lng: 0 }, R),
            speedKmh: Math.max(0, geo.surfaceSpeedKmh(o.lat, this.eqSpeed)),
            distMagN: geo.greatCircleKm(o, nPos, R),
            declination: geo.declinationApprox(o, nPos),
            daylightHours: light.hours,
            phenomenon: light.kind,
            noonElevation: sun.noonElevationDeg(o.lat, decl),
          },
        };
      }

      /** Text for the "Magnetic Drift Update" card. */
      driftText(template, snap) {
        const sn = snap || this.snapshot();
        return String(template).replace('{year}', String(sn.yearInt)).replace('{speed}', String(Math.round(sn.north.speed))).replace('{early}', String(Math.round(sn.early)));
      }
    }
    Explorer.KEYS = KEYS;
    return Explorer;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
