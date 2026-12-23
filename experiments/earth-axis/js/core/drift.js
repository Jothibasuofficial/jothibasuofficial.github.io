/**
 * Earth Axis Explorer: magnetic pole drift over time.
 *   - pure functions over a yearly pole series (data/poles.js): position at any (fractional)
 *     year, trail, drift speed, distance to the geographic pole
 *   - Timeline: a DOM-free playback engine (Emitter) the UI drives with a frame clock
 */
JB.module('pg.earthAxis.drift', (JB) => {
  const { poleAt, trail, pathLengthKm, speedKmPerYear, averageSpeedKmPerYear, offsetFromGeoKm, closestApproach, speedSeries } = JB.require('pg.earthAxis.parts.DriftPath');
  const { Timeline } = JB.require('pg.earthAxis.parts.DriftTimeline');

  return { poleAt, trail, pathLengthKm, speedKmPerYear, averageSpeedKmPerYear, offsetFromGeoKm, closestApproach, speedSeries, Timeline };
});
