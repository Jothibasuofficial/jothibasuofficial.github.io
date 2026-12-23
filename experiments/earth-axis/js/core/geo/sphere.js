/** Angles, vectors and great circles. */
JB.module('pg.earthAxis.parts.GeoSphere', (JB) => {
  const { toRad, toDeg, R_KM } = JB.require('pg.earthAxis.parts.GeoKit');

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

  return { normLng, toVec, fromVec, centralAngle, greatCircleKm, initialBearing, slerp, greatCirclePath, latitudeCircle, surfaceSpeedKmh, declinationApprox };
});
