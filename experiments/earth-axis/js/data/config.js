/**
 * Earth Axis Explorer: constants and third-party asset locations.
 *
 * Every remote URL is pinned to an exact version so the page renders the same
 * tomorrow as today. Each asset lists mirrors; the loader tries them in order.
 *   globe.gl 2.46.2   UMD bundle, includes three.js (no further script requests)
 *   three-globe 2.45.7 example textures (NASA Blue Marble / Black Marble, topology, night sky)
 *   Natural Earth 1:110m admin-0 countries (as shipped with globe.gl 2.46.2 examples)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.config', function () {
    const GLOBE_GL = '2.46.2';
    const THREE_GLOBE = '2.45.7';
    const tex = (file) => [
      'https://cdn.jsdelivr.net/npm/three-globe@' + THREE_GLOBE + '/example/img/' + file,
      'https://unpkg.com/three-globe@' + THREE_GLOBE + '/example/img/' + file,
    ];

    return Object.freeze({
      versions: Object.freeze({ globeGl: GLOBE_GL, threeGlobe: THREE_GLOBE }),
      libs: Object.freeze({
        globe: Object.freeze([
          'https://cdn.jsdelivr.net/npm/globe.gl@' + GLOBE_GL + '/dist/globe.gl.min.js',
          'https://unpkg.com/globe.gl@' + GLOBE_GL + '/dist/globe.gl.min.js',
        ]),
      }),
      textures: Object.freeze({
        day: Object.freeze(tex('earth-blue-marble.jpg')),
        night: Object.freeze(tex('earth-night.jpg')),
        bump: Object.freeze(tex('earth-topology.png')),
        sky: Object.freeze(tex('night-sky.png')),
      }),
      countries: Object.freeze([
        'https://cdn.jsdelivr.net/npm/globe.gl@' + GLOBE_GL + '/example/datasets/ne_110m_admin_0_countries.geojson',
        'https://unpkg.com/globe.gl@' + GLOBE_GL + '/example/datasets/ne_110m_admin_0_countries.geojson',
      ]),
      /** Give up on a CDN mirror after this long and try the next one. */
      loadTimeoutMs: 20000,

      /* Physical constants (kept from the original simulation). */
      EARTH_RADIUS_KM: 6371,
      /** Rotation speed of the surface at the equator, km/h (40,075 km / ~23.93 h). */
      EQUATORIAL_SPEED_KMH: 1670,

      /* Interaction tuning */
      autoRotateSpeed: 0.5,
      flyMs: 1000,
      searchFlyMs: 1500,
      introFlyMs: 2000,
      /** Timeline playback speeds in years per second. */
      speeds: Object.freeze([
        Object.freeze({ id: '1x', label: '1×', yps: 6 }),
        Object.freeze({ id: '2x', label: '2×', yps: 15 }),
        Object.freeze({ id: '5x', label: '5×', yps: 40 }),
      ]),
    });
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
