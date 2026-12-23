/** Shared by the parts of polar-map.js. */
JB.module('pg.earthAxis.parts.PolarMapKit', () => {
  const NS = 'http://www.w3.org/2000/svg';
  const MAX_COLAT = 40;
  const S = 100; // svg units for r = 1

  const n2 = (v) => Math.round(v * 100) / 100;

  return { NS, MAX_COLAT, S, n2 };
});
