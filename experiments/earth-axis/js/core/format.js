/**
 * Earth Axis Explorer: display formatting for coordinates and quantities. Pure.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.format', function () {
    const fixed = (v, dp) => (Math.round(v * 10 ** dp) / 10 ** dp).toFixed(dp);
    const lat = (v, dp) => fixed(Math.abs(v), dp == null ? 1 : dp) + '°' + (v >= 0 ? 'N' : 'S');
    const lng = (v, dp) => fixed(Math.abs(v), dp == null ? 1 : dp) + '°' + (v >= 0 ? 'E' : 'W');
    const latLng = (p, dp) => lat(p.lat, dp) + ' ' + lng(p.lng, dp);
    const int = (v) => Math.round(v).toLocaleString('en-US');
    /** 13.6 -> "13 h 36 m" */
    function hours(h) {
      const total = Math.round(h * 60);
      return Math.floor(total / 60) + ' h ' + String(total % 60).padStart(2, '0') + ' m';
    }
    /** Signed degrees with a direction word: +2.4 -> "2.4° E", -3 -> "3.0° W". */
    const bearing = (v, dp) => (v == null ? 'n/a' : fixed(Math.abs(v), dp == null ? 1 : dp) + '° ' + (Math.abs(v) < 0.05 ? '' : v > 0 ? 'E' : 'W')).trim();
    const signedDeg = (v, dp) => (v > 0 ? '+' : v < 0 ? '−' : '') + fixed(Math.abs(v), dp == null ? 1 : dp) + '°';
    /** Original HUD format: "LAT: 11.1 LNG: 78.7 ALT: 2.0" */
    const hud = (o) => 'LAT: ' + fixed(o.lat, 1) + ' LNG: ' + fixed(o.lng, 1) + ' ALT: ' + fixed(o.altitude || 0, 1);
    return { fixed, lat, lng, latLng, int, hours, bearing, signedDeg, hud };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
