/** Unit tests: earth-axis, details. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { format, poles, places, config, copy, Explorer, near } = require('./support');

/* ---------------- format ---------------- */
test('format helpers', () => {
  assert.equal(format.lat(11.127), '11.1°N'); assert.equal(format.lat(-64.4), '64.4°S');
  assert.equal(format.lng(-114.4), '114.4°W'); assert.equal(format.latLng({ lat: 82.7, lng: -114.4 }), '82.7°N 114.4°W');
  assert.equal(format.hours(13.6), '13 h 36 m'); assert.equal(format.hours(24), '24 h 00 m');
  assert.equal(format.bearing(-3.04), '3.0° W'); assert.equal(format.bearing(null), 'n/a');
  assert.equal(format.hud({ lat: 11.12, lng: 78.65, altitude: 2 }), 'LAT: 11.1 LNG: 78.7 ALT: 2.0');
  assert.equal(format.int(12345.6), '12,346');
});

/* ---------------- explorer ---------------- */
test('Explorer state emits only real changes and derives every readout', () => {
  const ex = new Explorer({ poles, places, config, year: 2025, day: 172 });
  const seen = [];
  ex.on('change', (e) => seen.push(e.changed.join(',')));
  assert.deepEqual(ex.set({ year: 2025 }), []);
  assert.deepEqual(ex.set({ year: 1990, day: 400 }), ['year', 'day']);
  assert.equal(ex.state.day, 365);
  ex.set({ observer: { lat: 11.12, lng: 438.65 } }); // same as the home view: no event
  ex.set({ observer: { lat: 20, lng: 440 } });
  assert.equal(ex.state.observer.lng, 80); assert.equal(ex.state.observer.altitude, 2);
  ex.set({ observer: { lat: 11.12, lng: 78.65 } });
  assert.deepEqual(seen, ['year,day', 'observer', 'observer']);

  ex.set({ year: 2025, day: 172 });
  const s = ex.snapshot();
  near(s.observer.distGeoN, (90 - 11.12) * Math.PI / 180 * 6371, 1e-6);
  near(s.observer.speedKmh, 1670 * Math.cos(11.12 * Math.PI / 180), 1e-9);
  assert.ok(s.observer.declination != null && Math.abs(s.observer.declination) < 20);
  near(s.north.lat, 85.778, 0.001);
  near(s.subsolarLat, 23.44, 0.06);
  assert.equal(s.date, 'Jun 21');
  ex.set({ year: 1904 }); assert.equal(ex.snapshot().date, 'Jun 21', 'labels ignore leap years'); ex.set({ year: 2025 });
  assert.equal(s.observer.phenomenon, 'day');
  ex.set({ observer: { lat: 75, lng: 20 } });
  assert.equal(ex.snapshot().observer.phenomenon, 'polar-day');
  ex.set({ day: 355 });
  assert.equal(ex.snapshot().observer.phenomenon, 'polar-night');

  assert.deepEqual(ex.placePosition('focus'), { lat: 11.1271, lng: 78.6569 });
  const n1900 = ex.placePosition('mag-n', 1900);
  near(n1900.lat, 70.46, 0.01);
  assert.match(ex.driftText(copy.cards.drift.template), /^Modelled drift speed in 2025: \d+ km\/year towards Siberia\. Historically, this was only 9 km\/year before 1970\.$/);
});
