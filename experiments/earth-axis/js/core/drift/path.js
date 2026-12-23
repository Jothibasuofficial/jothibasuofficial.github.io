/** Where a pole was, how far and how fast it moved. */
JB.module('pg.earthAxis.parts.DriftPath', (JB) => {
  const geo = JB.require('pg.earthAxis.geo');

  const clampYear = (s, y) => Math.max(s.from, Math.min(s.to, y));
  const sample = (s, i) => ({ lat: s.lat[i], lng: s.lng[i] });

  /** Interpolated pole position for a (fractional) year, clamped to the series range. */
  function poleAt(series, year) {
    const y = clampYear(series, year);
    const f = (y - series.from) / series.step;
    const i = Math.min(Math.floor(f), series.lat.length - 1);
    const t = f - i;
    const p = i >= series.lat.length - 1 || t < 1e-9 ? sample(series, i) : geo.slerp(sample(series, i), sample(series, i + 1), t);
    return { lat: p.lat, lng: p.lng, year: y };
  }

  /** Positions from `from` to `to` inclusive at every sample year, plus exact fractional end points. */
  function trail(series, from, to, everyYears) {
    const a = clampYear(series, Math.min(from, to)), b = clampYear(series, Math.max(from, to));
    const every = Math.max(series.step, everyYears || series.step);
    const out = [poleAt(series, a)];
    for (let y = Math.ceil(a / every) * every; y < b; y += every) if (y > a) out.push(poleAt(series, y));
    if (b > a) out.push(poleAt(series, b));
    return out;
  }

  /** Length of the drift path between two years, km. */
  function pathLengthKm(series, from, to, radiusKm) {
    const pts = trail(series, from, to, series.step);
    let d = 0;
    for (let i = 1; i < pts.length; i++) d += geo.greatCircleKm(pts[i - 1], pts[i], radiusKm);
    return d;
  }

  /** Drift speed around a year (km/year): distance covered over the one-year window centred on it. */
  function speedKmPerYear(series, year, radiusKm) {
    let a = year - 0.5, b = year + 0.5;
    if (a < series.from) { a = series.from; b = a + 1; }
    if (b > series.to) { b = series.to; a = b - 1; }
    return pathLengthKm(series, a, b, radiusKm) / (b - a);
  }

  /** Average speed over a span, km/year. */
  const averageSpeedKmPerYear = (series, from, to, radiusKm) => (to === from ? 0 : pathLengthKm(series, from, to, radiusKm) / Math.abs(to - from));

  /** Distance from the pole of `series` (in `year`) to the geographic pole of the same hemisphere. */
  function offsetFromGeoKm(series, year, radiusKm) {
    const p = poleAt(series, year);
    return geo.greatCircleKm(p, { lat: p.lat >= 0 ? 90 : -90, lng: 0 }, radiusKm);
  }

  /** Year (within the series) at which a series came closest to its geographic pole. */
  function closestApproach(series, radiusKm) {
    let best = { year: series.from, km: Infinity };
    for (let y = series.from; y <= series.to; y += series.step) { const km = offsetFromGeoKm(series, y, radiusKm); if (km < best.km) best = { year: y, km }; }
    return best;
  }

  /** Speeds for every sample year (for sparklines). */
  const speedSeries = (series, from, to, radiusKm) => {
    const out = [];
    for (let y = Math.max(series.from, from); y <= Math.min(series.to, to); y += series.step) out.push({ year: y, v: speedKmPerYear(series, y, radiusKm) });
    return out;
  };

  return { poleAt, trail, pathLengthKm, speedKmPerYear, averageSpeedKmPerYear, offsetFromGeoKm, closestApproach, speedSeries };
});
