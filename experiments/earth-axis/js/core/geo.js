/**
 * Earth Axis Explorer: spherical geometry. Pure, DOM-free, deterministic.
 * Points are { lat, lng } in degrees (east and north positive).
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.geo', function () {
    const R_KM = 6371;
    const RAD = Math.PI / 180;
    const toRad = (d) => d * RAD;
    const toDeg = (r) => r / RAD;
    const clamp1 = (v) => Math.max(-1, Math.min(1, v));

    /** Wrap a longitude into (-180, 180]. */
    function normLng(lng) {
      let l = ((lng + 180) % 360 + 360) % 360 - 180;
      if (l === -180) l = 180;
      return l;
    }

    /** Unit vector (x toward 0°E on the equator, z toward the North Pole). */
    function toVec(p) {
      const φ = toRad(p.lat), λ = toRad(p.lng);
      return [Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ)];
    }
    function fromVec(v) {
      const n = Math.hypot(v[0], v[1], v[2]) || 1;
      const x = v[0] / n, y = v[1] / n, z = v[2] / n;
      const lat = toDeg(Math.asin(clamp1(z)));
      const lng = Math.abs(lat) > 89.999999 ? 0 : normLng(toDeg(Math.atan2(y, x)));
      return { lat, lng };
    }

    /** Central angle between two points, radians (haversine: stable for small distances). */
    function centralAngle(a, b) {
      const φ1 = toRad(a.lat), φ2 = toRad(b.lat);
      const dφ = φ2 - φ1, dλ = toRad(b.lng - a.lng);
      const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
      return 2 * Math.asin(Math.min(1, Math.sqrt(h)));
    }
    const greatCircleKm = (a, b, radiusKm) => centralAngle(a, b) * (radiusKm || R_KM);

    /** Initial great-circle bearing from a to b, degrees clockwise from true north in [0, 360). */
    function initialBearing(a, b) {
      const φ1 = toRad(a.lat), φ2 = toRad(b.lat), dλ = toRad(b.lng - a.lng);
      const y = Math.sin(dλ) * Math.cos(φ2);
      const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ);
      return (toDeg(Math.atan2(y, x)) + 360) % 360;
    }

    /** Spherical linear interpolation along the shorter great circle (handles the antimeridian). */
    function slerp(a, b, t) {
      if (t <= 0) return { lat: a.lat, lng: a.lng };
      if (t >= 1) return { lat: b.lat, lng: b.lng };
      const va = toVec(a), vb = toVec(b);
      const ω = centralAngle(a, b);
      if (ω < 1e-12) return { lat: a.lat, lng: a.lng };
      const s = Math.sin(ω);
      const ka = Math.sin((1 - t) * ω) / s, kb = Math.sin(t * ω) / s;
      return fromVec([ka * va[0] + kb * vb[0], ka * va[1] + kb * vb[1], ka * va[2] + kb * vb[2]]);
    }

    /** n+1 points along the great circle from a to b, as [lat, lng] pairs (globe.gl path format). */
    function greatCirclePath(a, b, n) {
      const steps = Math.max(1, n || 32), out = [];
      for (let i = 0; i <= steps; i++) { const p = slerp(a, b, i / steps); out.push([p.lat, p.lng]); }
      return out;
    }

    /** A parallel (circle of constant latitude) as [lat, lng] pairs, closed. */
    function latitudeCircle(lat, stepDeg) {
      const step = stepDeg || 4, out = [];
      for (let l = -180; l <= 180 + 1e-9; l += step) out.push([lat, l]);
      return out;
    }

    /** Speed of the surface due to Earth's rotation at a latitude (km/h). */
    const surfaceSpeedKmh = (lat, equatorialKmh) => (equatorialKmh || 1670) * Math.cos(toRad(lat));

    /**
     * Teaching approximation of magnetic declination: the angle between true north and the
     * great-circle direction to the magnetic dip pole, in (-180, 180], east positive.
     * Returns null at the geographic poles (true north is undefined) or at the dip pole itself.
     */
    function declinationApprox(observer, magPole) {
      if (Math.abs(observer.lat) > 89.9999 || centralAngle(observer, magPole) < 1e-9) return null;
      const b = initialBearing(observer, magPole);
      return b > 180 ? b - 360 : b;
    }

    /**
     * Azimuthal equidistant projection centred on a pole. Returns { x, y, r } where r = 1 at
     * `maxColat` degrees from the pole. SVG orientation (y grows downward):
     * north view has 0° longitude at the bottom, south view has it at the top, east increases
     * counter-clockwise (north) / clockwise (south), as seen from above each pole.
     */
    function polarProject(p, hemi, maxColat) {
      const colat = hemi === 'south' ? 90 + p.lat : 90 - p.lat;
      const r = colat / (maxColat || 40);
      const λ = toRad(p.lng);
      return hemi === 'south' ? { x: r * Math.sin(λ), y: -r * Math.cos(λ), r } : { x: r * Math.sin(λ), y: r * Math.cos(λ), r };
    }

    /** Inverse of polarProject. */
    function polarUnproject(x, y, hemi, maxColat) {
      const r = Math.hypot(x, y);
      const colat = r * (maxColat || 40);
      const lng = r < 1e-12 ? 0 : normLng(toDeg(hemi === 'south' ? Math.atan2(x, -y) : Math.atan2(x, y)));
      const lat = hemi === 'south' ? colat - 90 : 90 - colat;
      return { lat: Math.max(-90, Math.min(90, lat)), lng };
    }

    /** Signed area and centroid of a lng/lat ring (planar shoelace, fine for country-sized rings). */
    function ringCentroid(ring) {
      let a = 0, cx = 0, cy = 0;
      for (let i = 0, n = ring.length, j = n - 1; i < n; j = i++) {
        const [x0, y0] = ring[j], [x1, y1] = ring[i];
        const f = x0 * y1 - x1 * y0;
        a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
      }
      if (Math.abs(a) < 1e-12) {
        const m = ring.reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]);
        return { area: 0, lng: m[0] / ring.length, lat: m[1] / ring.length };
      }
      return { area: Math.abs(a / 2), lng: cx / (3 * a), lat: cy / (3 * a) };
    }

    /** Label point of a GeoJSON Polygon / MultiPolygon: centroid of its largest outer ring. */
    function geometryCentroid(geometry) {
      if (!geometry || !geometry.coordinates) return null;
      const polys = geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : [];
      let best = null;
      polys.forEach((poly) => { const c = poly && poly[0] && poly[0].length ? ringCentroid(poly[0]) : null; if (c && (!best || c.area > best.area)) best = c; });
      return best ? { lat: best.lat, lng: normLng(best.lng) } : null;
    }

    return { R_KM, toRad, toDeg, normLng, toVec, fromVec, centralAngle, greatCircleKm, initialBearing, slerp, greatCirclePath, latitudeCircle, surfaceSpeedKmh, declinationApprox, polarProject, polarUnproject, ringCentroid, geometryCentroid };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
