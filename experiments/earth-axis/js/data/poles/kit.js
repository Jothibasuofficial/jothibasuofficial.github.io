/** Shared by the parts of poles.js. */
JB.module('pg.earthAxis.parts.PolesKit', () => {
  const FROM = 1590;
  const TO = 2025;
  const series = (name, lat, lng) => Object.freeze({ name, from: FROM, to: TO, step: 1, lat: Object.freeze(lat), lng: Object.freeze(lng) });

  return { FROM, TO, series };
});
