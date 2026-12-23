/** Unit tests: earth-axis, original metrics. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { geo, near, poles, drift } = require('./support');

test('original metrics: distance to North Pole and surface speed', () => {
  const tn = { lat: 11.12, lng: 78.65 };
  near(geo.greatCircleKm(tn, { lat: 90, lng: 0 }), (90 - 11.12) * Math.PI / 180 * 6371, 1e-6);
  near(geo.surfaceSpeedKmh(0), 1670, 1e-9);
  near(geo.surfaceSpeedKmh(60), 835, 1e-9);
  near(geo.surfaceSpeedKmh(90), 0, 1e-9);
});

test('slerp crosses the antimeridian the short way', () => {
  const a = { lat: 86.31, lng: -160.34 }, b = { lat: 86.49, lng: 162.87 };
  const mid = geo.slerp(a, b, 0.5);
  assert.ok(Math.abs(mid.lng) > 160, 'midpoint should stay near the 180° meridian, got ' + mid.lng);
  near(geo.greatCircleKm(a, mid) + geo.greatCircleKm(mid, b), geo.greatCircleKm(a, b), 1e-6);
  const path = geo.greatCirclePath({ lat: 0, lng: 0 }, { lat: 0, lng: 90 }, 4);
  assert.equal(path.length, 5); near(path[2][1], 45, 1e-9);
  assert.equal(geo.latitudeCircle(66.56, 4).length, 91);
});

test('declination approximation points at the dip pole', () => {
  near(geo.declinationApprox({ lat: 0, lng: 0 }, { lat: 80, lng: 0 }), 0, 1e-9);
  assert.ok(geo.declinationApprox({ lat: 50, lng: 0 }, { lat: 80, lng: 40 }) > 0, 'pole to the east => east declination');
  assert.ok(geo.declinationApprox({ lat: 50, lng: 0 }, { lat: 80, lng: -40 }) < 0, 'pole to the west => west declination');
  assert.equal(geo.declinationApprox({ lat: 90, lng: 0 }, { lat: 80, lng: 0 }), null);
});

test('polar projection round-trips in both hemispheres', () => {
  [['north', { lat: 75, lng: -100 }], ['north', { lat: 86.5, lng: 162.9 }], ['south', { lat: -64, lng: 137 }], ['south', { lat: -78, lng: -156 }]].forEach(([h, p]) => {
    const xy = geo.polarProject(p, h, 40);
    const back = geo.polarUnproject(xy.x, xy.y, h, 40);
    near(back.lat, p.lat, 1e-9, h + ' lat'); near(back.lng, p.lng, 1e-9, h + ' lng');
  });
  const n0 = geo.polarProject({ lat: 50, lng: 0 }, 'north', 40);
  near(n0.x, 0, 1e-12); near(n0.y, 1, 1e-12); // 0° at the bottom, rim at 50°N
  near(geo.polarProject({ lat: 60, lng: 90 }, 'north', 40).x, 0.75, 1e-12); // 90°E to the right
  assert.deepEqual(geo.polarUnproject(0, 0, 'north', 40), { lat: 90, lng: 0 });
});

test('geometry centroid uses the largest outer ring', () => {
  const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]];
  const c = geo.geometryCentroid({ type: 'MultiPolygon', coordinates: [[sq(0, 0, 1)], [sq(10, 20, 4)]] });
  near(c.lng, 12, 1e-9); near(c.lat, 22, 1e-9);
  assert.equal(geo.geometryCentroid(null), null);
});

/* ---------------- drift ---------------- */
test('poleAt interpolates between yearly samples and clamps the range', () => {
  const s = poles.north;
  const p2020 = drift.poleAt(s, 2020);
  assert.equal(p2020.lat, s.lat[430]); assert.equal(p2020.lng, s.lng[430]);
  const mid = drift.poleAt(s, 2020.5);
  near(geo.greatCircleKm(drift.poleAt(s, 2020), mid), geo.greatCircleKm(mid, drift.poleAt(s, 2021)), 1e-6);
  assert.equal(drift.poleAt(s, 3000).year, 2025);
  assert.equal(drift.poleAt(s, 1000).year, 1590);
});

test('drift speeds match the published story (about 9 km/yr pre-1970, ~55 km/yr c. 2005, ~40 km/yr c. 2021)', () => {
  const s = poles.north;
  near(drift.averageSpeedKmPerYear(s, 1900, 1970), 9.1, 1);
  near(drift.speedKmPerYear(s, 2005), 55, 3);
  near(drift.speedKmPerYear(s, 2021), 41, 3);
  assert.ok(drift.speedKmPerYear(s, 2025) < drift.speedKmPerYear(s, 2010), 'drift is slowing');
  // offset from the geographic pole shrank from ~2,170 km in 1900 to under 500 km in 2025
  near(drift.offsetFromGeoKm(s, 1900), 2172, 15);
  assert.ok(drift.offsetFromGeoKm(s, 2025) < 500);
  const ca = drift.closestApproach(s);
  assert.ok(ca.year >= 2017 && ca.year <= 2021, 'closest approach around 2019, got ' + ca.year);
  near(drift.offsetFromGeoKm(poles.south, 2005), 2830, 15); // original copy quotes ~2,826 km
});

test('trail includes fractional end points and every sample year', () => {
  const t = drift.trail(poles.north, 2000, 2003.5);
  assert.deepEqual(t.map((p) => p.year), [2000, 2001, 2002, 2003, 2003.5]);
  assert.equal(drift.trail(poles.north, 2025, 2025).length, 1);
  assert.equal(drift.trail(poles.north, 1900, 2025, 5).length, 26);
  assert.equal(drift.speedSeries(poles.north, 1900, 2025).length, 126);
});
