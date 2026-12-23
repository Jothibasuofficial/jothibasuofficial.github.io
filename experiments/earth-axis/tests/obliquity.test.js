/** Unit tests: earth-axis, obliquity. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { drift, near, sun, copy, CountryIndex } = require('./support');

test('Timeline plays, clamps, steps and ends', () => {
  const tl = new drift.Timeline({ from: 1900, to: 2025, year: 2000, speed: 10 });
  const events = [];
  ['change', 'play', 'pause', 'end', 'span'].forEach((e) => tl.on(e, (p) => events.push(e)));
  assert.equal(tl.setYear(1800), true); assert.equal(tl.year, 1900);
  assert.equal(tl.setYear(1900), false);
  tl.step(+5); assert.equal(tl.year, 1905);
  tl.tick(1); assert.equal(tl.year, 1905, 'tick does nothing while paused');
  tl.play(); tl.tick(0.5); assert.equal(tl.year, 1910);
  tl.setYear(2024); tl.tick(1);
  assert.equal(tl.year, 2025); assert.equal(tl.playing, false);
  assert.ok(events.includes('end'));
  tl.play(); assert.equal(tl.year, 1900, 'play at the end rewinds');
  assert.equal(tl.toggle(), false); assert.equal(tl.playing, false);
  tl.setYear(1700); assert.equal(tl.year, 1900);
  tl.setSpan(1590, 2025); tl.setYear(1700); assert.equal(tl.year, 1700);
  tl.setSpan(1900, 2025); assert.equal(tl.year, 1900, 'narrowing the span clamps the year');
  assert.throws(() => tl.setSpan(2000, 1990), RangeError);
  near(tl.progress, 0, 1e-12);
});

/* ---------------- sun ---------------- */
test('obliquity (IAU 2006) and tilt circles', () => {
  near(sun.obliquityDeg(2000), 84381.406 / 3600, 1e-9); // 23.4392794°
  near(sun.obliquityDeg(2025), 23.436, 0.001);
  assert.ok(sun.obliquityDeg(1600) > sun.obliquityDeg(2025), 'tilt is decreasing');
  const c = sun.circles(23.44);
  near(c.polar, 66.56, 1e-9); near(c.tropic, 23.44, 1e-9);
});

test('solar declination at equinoxes and solstices', () => {
  near(sun.solarDeclinationDeg(172, 2025), 23.44, 0.06); // ~Jun 21
  near(sun.solarDeclinationDeg(355, 2025), -23.44, 0.06); // ~Dec 21
  near(sun.solarDeclinationDeg(79, 2025), 0, 0.5); // ~Mar 20
  near(sun.solarDeclinationDeg(266, 2025), 0, 0.5); // ~Sep 23
  assert.equal(sun.dateLabel(172, 2025), 'Jun 21');
  assert.equal(sun.dateLabel(1, 2025), 'Jan 1');
  assert.equal(sun.isLeap(2024), true); assert.equal(sun.isLeap(1900), false); assert.equal(sun.isLeap(2000), true);
  assert.equal(sun.nearestPreset(copy.seasons, 173, 2).id, 'jun');
  assert.equal(sun.nearestPreset(copy.seasons, 120, 2), null);
});

test('daylight: equator ~12 h, midnight sun and polar night', () => {
  near(sun.daylight(0, 23.44).hours, 12, 1e-9);
  assert.equal(sun.daylight(70, 23.44).kind, 'polar-day');
  assert.equal(sun.daylight(70, -23.44).kind, 'polar-night');
  assert.equal(sun.daylight(-80, -23.44).kind, 'polar-day');
  assert.equal(sun.daylight(90, 10).kind, 'polar-day');
  const london = sun.daylight(51.5, 23.44);
  near(london.hours, 16.3, 0.3);
  near(sun.noonElevationDeg(23.44, 23.44), 90, 1e-9);
  near(sun.midnightSunLatitude(23.44), 66.56, 1e-9);
  assert.equal(sun.midnightSunLatitude(0), null);
});

/* ---------------- countries ---------------- */
test('CountryIndex normalises Natural Earth properties and ranks search hits', () => {
  const sq = (x, y) => ({ type: 'Polygon', coordinates: [[[x, y], [x + 2, y], [x + 2, y + 2], [x, y + 2], [x, y]]] });
  const idx = new CountryIndex([
    { properties: { ADMIN: 'India', ISO_A3: 'IND', CONTINENT: 'Asia', POP_EST: 1366417754 }, geometry: sq(77, 20) },
    { properties: { ADMIN: 'Indonesia', ISO_A3: 'IDN' }, geometry: sq(110, -5) },
    { properties: { ADMIN: 'France', ISO_A3: '-99', ISO_A3_EH: 'FRA' }, geometry: sq(1, 45) },
    { properties: { ADMIN: 'British Indian Ocean Territory', ISO_A3: 'IOT' }, geometry: sq(72, -7) },
    { properties: { NAME: 'Kosovo', ISO_A3: '-99', ISO_A3_EH: '-99', ADM0_A3: 'KOS' }, geometry: sq(20, 42) },
  ]);
  assert.equal(idx.size, 5);
  assert.deepEqual(idx.search('ind').map((c) => c.iso), ['IND', 'IDN', 'IOT']);
  assert.deepEqual(idx.search('fra').map((c) => c.name), ['France']);
  assert.equal(idx.byIso('fra').name, 'France');
  assert.equal(idx.byIso('KOS').name, 'Kosovo');
  assert.deepEqual(idx.byIso('IND').center, { lat: 21, lng: 78 });
  assert.deepEqual(idx.search(''), []);
  assert.equal(idx.search('a', 2).length, 2);
});
