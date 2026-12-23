/** Everything the panels show for one moment. */
JB.module('pg.earthAxis.parts.ExplorerSnapshot', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const geo = JB.require('pg.earthAxis.geo');
  const drift = JB.require('pg.earthAxis.drift');
  const sun = JB.require('pg.earthAxis.sun');

  class ExplorerSnapshot extends Emitter {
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

  return ExplorerSnapshot;
});
