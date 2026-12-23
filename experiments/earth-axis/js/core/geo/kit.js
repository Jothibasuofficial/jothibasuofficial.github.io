/** Shared by the parts of geo.js. */
JB.module('pg.earthAxis.parts.GeoKit', () => {
  const R_KM = 6371;
  const RAD = Math.PI / 180;
  const toRad = (d) => d * RAD;
  const toDeg = (r) => r / RAD;

  return { R_KM, toRad, toDeg };
});
