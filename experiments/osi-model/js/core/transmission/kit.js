/** Shared by the parts of transmission.js. */
JB.module('pg.osiModel.parts.TransmissionKit', () => {
  const STATES = ['idle', 'playing', 'stepping', 'paused', 'done'];

  return { STATES };
});
