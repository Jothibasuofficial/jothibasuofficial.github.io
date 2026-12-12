/**
 * Earth Axis Explorer: axial tilt and seasons. Pure, DOM-free.
 *   obliquity    IAU 2006 (Capitaine et al. 2003) mean obliquity of the ecliptic
 *   declination  Astronomical Almanac low-precision Sun position (about 0.01° accuracy)
 *   day length   sunrise hour angle for the geometric centre of the Sun (no refraction)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.sun', function () {
    const RAD = Math.PI / 180;
    const DAY_MS = 86400000;
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    /** Mean obliquity (axial tilt) in degrees for a (fractional) calendar year. */
    function obliquityDeg(year) {
      const T = (year - 2000) / 100;
      const arcsec = 84381.406 - 46.836769 * T - 0.0001831 * T * T + 0.0020034 * T ** 3 - 0.000000576 * T ** 4 - 0.0000000434 * T ** 5;
      return arcsec / 3600;
    }

    const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const daysInYear = (y) => (isLeap(y) ? 366 : 365);

    /** Days from J2000.0 (2000-01-01 12:00) to local noon of day-of-year `doy` (1-based) in `year`. */
    function daysSinceJ2000(year, doy) {
      const jan1 = new Date(0); jan1.setUTCFullYear(Math.floor(year), 0, 1); jan1.setUTCHours(12, 0, 0, 0);
      return (jan1.getTime() - Date.UTC(2000, 0, 1, 12)) / DAY_MS + (doy - 1);
    }

    /** Sun's ecliptic longitude, degrees [0, 360). */
    function eclipticLongitude(n) {
      const L = 280.46 + 0.9856474 * n;
      const g = (357.528 + 0.9856003 * n) * RAD;
      return (((L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) + 360) % 360;
    }

    /** Solar declination (subsolar latitude), degrees, for day-of-year `doy` of `year`. */
    function solarDeclinationDeg(doy, year) {
      const y = year == null ? 2025 : year;
      const n = daysSinceJ2000(y, doy);
      const ε = obliquityDeg(y + (doy - 1) / daysInYear(Math.floor(y))) * RAD;
      return Math.asin(Math.sin(ε) * Math.sin(eclipticLongitude(n) * RAD)) / RAD;
    }

    /**
     * Daylight at a latitude for a given solar declination.
     * kind: 'day' (normal), 'polar-day' (midnight sun) or 'polar-night'.
     */
    function daylight(latDeg, declDeg) {
      const cosH = -Math.tan(latDeg * RAD) * Math.tan(declDeg * RAD);
      if (!Number.isFinite(cosH) || Math.abs(latDeg) >= 90) {
        // exactly at a pole: day if the Sun is on that side of the equator
        const sunUp = Math.sign(latDeg) === Math.sign(declDeg) && declDeg !== 0;
        return { hours: sunUp ? 24 : declDeg === 0 ? 12 : 0, kind: sunUp ? 'polar-day' : declDeg === 0 ? 'day' : 'polar-night' };
      }
      if (cosH <= -1) return { hours: 24, kind: 'polar-day' };
      if (cosH >= 1) return { hours: 0, kind: 'polar-night' };
      return { hours: (2 * Math.acos(cosH)) / RAD / 15, kind: 'day' };
    }

    /** Height of the Sun above the horizon at local solar noon, degrees (negative = below). */
    const noonElevationDeg = (latDeg, declDeg) => 90 - Math.abs(latDeg - declDeg);

    /** Latitudes that the tilt defines. */
    const circles = (obliquity) => ({ tropic: obliquity, polar: 90 - obliquity });

    /** Latitude poleward of which the Sun does not set (sign follows the declination). */
    const midnightSunLatitude = (declDeg) => (declDeg === 0 ? null : Math.sign(declDeg) * (90 - Math.abs(declDeg)));

    /** "Jun 21" for a day-of-year. */
    function dateLabel(doy, year) {
      const d = new Date(0); d.setUTCFullYear(year == null ? 2025 : Math.floor(year), 0, Math.round(doy)); d.setUTCHours(12);
      return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
    }

    /** Preset closest to a day-of-year (within `tolerance` days), or null. */
    function nearestPreset(presets, doy, tolerance) {
      let best = null;
      presets.forEach((p) => { const d = Math.abs(p.day - doy); if (d <= (tolerance == null ? 0 : tolerance) && (!best || d < Math.abs(best.day - doy))) best = p; });
      return best;
    }

    return { obliquityDeg, isLeap, daysInYear, daysSinceJ2000, eclipticLongitude, solarDeclinationDeg, daylight, noonElevationDeg, circles, midnightSunLatitude, dateLabel, nearestPreset };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
