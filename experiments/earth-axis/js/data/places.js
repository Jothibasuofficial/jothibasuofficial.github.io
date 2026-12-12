/**
 * Earth Axis Explorer: the points of interest shown on the globe and in the
 * "Poles & places" list. Geographic poles are fixed; the magnetic entries are
 * `dynamic`: their marker follows the year on the timeline (see data/poles.js),
 * while `survey2005` keeps the 2005 reference position quoted in the copy.
 *
 * `tone` names a design token (read from CSS at runtime), never a raw colour.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.earthAxis.places', function () {
    const list = [
      {
        id: 'geo-n', key: '1', short: 'Geo N', name: 'Geographic North Pole', type: 'geo', tone: '--jb-blue', icon: 'fa-location-crosshairs',
        lat: 90, lng: 0,
        desc: 'The northernmost point on Earth, where the imaginary spin axis passes through the surface. It is a fixed point in the middle of the Arctic Ocean.',
      },
      {
        id: 'geo-s', key: '2', short: 'Geo S', name: 'Geographic South Pole', type: 'geo', tone: '--jb-blue', icon: 'fa-location-crosshairs',
        lat: -90, lng: 0, elevationM: 2835,
        desc: 'The southernmost point on Earth, where the spin axis intersects the surface on the continent of Antarctica. It is located at an altitude of 2,835 meters.',
      },
      {
        id: 'mag-n', key: '3', short: 'Mag N', name: 'North Magnetic Pole (NMP)', type: 'mag', tone: '--jb-pink', icon: 'fa-magnet', dynamic: 'north',
        survey2005: { lat: 82.7, lng: -114.4, kmFromGeo: 810, milesFromGeo: 503 },
        desc: 'The point where magnetic field lines are vertical. In 2005, it was ~810km (503 miles) from the geographic pole.',
      },
      {
        id: 'mag-s', key: '4', short: 'Mag S', name: 'South Magnetic Pole (SMP)', type: 'mag', tone: '--jb-pink', icon: 'fa-magnet', dynamic: 'south',
        survey2005: { lat: -64.4, lng: 137.3, kmFromGeo: 2826, milesFromGeo: 1756 },
        desc: 'Located off the coast of Antarctica. In 2005, it was ~2,826km (1,756 miles) from the geographic pole.',
      },
      {
        id: 'focus', key: '5', short: 'Tamil Nadu', name: 'Tamil Nadu, India', type: 'focus', tone: '--jb-success', icon: 'fa-location-dot',
        lat: 11.1271, lng: 78.6569,
        desc: 'Primary observation zone for this laboratory simulation. Baseline coordinates for local planetary diagnostics.',
      },
    ];

    /** Where the camera starts (and where "reset view" returns): the observation zone. */
    const HOME_VIEW = Object.freeze({ lat: 11.12, lng: 78.65, altitude: 2 });
    /** Camera altitude used when flying to a selected place or country (globe radii). */
    const FOCUS_ALTITUDE = 1.5;

    list.forEach(Object.freeze);
    const byId = (id) => list.find((p) => p.id === id) || null;
    return Object.freeze({ list: Object.freeze(list), byId, HOME_VIEW, FOCUS_ALTITUDE });
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
