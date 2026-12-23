/**
 * Earth Axis Explorer: spherical geometry. Pure, DOM-free, deterministic.
 * Points are { lat, lng } in degrees (east and north positive).
 */
JB.module('pg.earthAxis.geo', (JB) => {
  const { toRad, toDeg, R_KM } = JB.require('pg.earthAxis.parts.GeoKit');
  const { normLng, toVec, fromVec, centralAngle, greatCircleKm, initialBearing, slerp, greatCirclePath, latitudeCircle, surfaceSpeedKmh, declinationApprox } = JB.require('pg.earthAxis.parts.GeoSphere');
  const { polarProject, polarUnproject, ringCentroid, geometryCentroid } = JB.require('pg.earthAxis.parts.GeoShapes');

  return { R_KM, toRad, toDeg, normLng, toVec, fromVec, centralAngle, greatCircleKm, initialBearing, slerp, greatCirclePath, latitudeCircle, surfaceSpeedKmh, declinationApprox, polarProject, polarUnproject, ringCentroid, geometryCentroid };
});
