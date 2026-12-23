/** Polar projection and centres of shapes. */
JB.module('pg.earthAxis.parts.GeoShapes', (JB) => {
  const { toRad, toDeg } = JB.require('pg.earthAxis.parts.GeoKit');
  const { normLng } = JB.require('pg.earthAxis.parts.GeoSphere');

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

  return { polarProject, polarUnproject, ringCentroid, geometryCentroid };
});
