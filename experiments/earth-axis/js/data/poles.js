/**
 * Earth Axis Explorer: modelled positions of the magnetic (dip) poles, one sample per year.
 *
 * Source: NOAA National Centers for Environmental Information (NCEI),
 *   "Wandering of the Geomagnetic Poles", IGRF pole locations 1590-2025
 *   https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles
 *   (raw files: https://www.ngdc.noaa.gov/geomag/data/poles/NP.xy and SP.xy)
 * 1590-1899 come from the historical gufm1 field model, 1900-2025 from the
 * International Geomagnetic Reference Field (IGRF). Dip poles are where the field
 * is vertical; they are not antipodal. Longitudes are converted from 0..360 E to
 * -180..180 (east positive); values are rounded to 0.001 degrees.
 *
 * Also from NCEI (WMM2025, epoch 2025.0): the centred-dipole "geomagnetic" poles sit
 * at 80.85 N 72.76 W and 80.85 S 107.24 E, and the dipole axis is inclined 9.21 degrees
 * to Earth's rotation axis. The NCEI-reported 2025 North dip pole is 85.762 N 139.298 E.
 */
JB.module('pg.earthAxis.poles', (JB) => {
  const { FROM, TO } = JB.require('pg.earthAxis.parts.PolesKit');
  const { NORTH } = JB.require('pg.earthAxis.parts.PolesNorth');
  const { SOUTH } = JB.require('pg.earthAxis.parts.PolesSouth');

  return Object.freeze({
    FROM, TO,
    /** Timeline spans offered in the UI (inclusive years). */
    SPANS: Object.freeze({
      modern: Object.freeze({ id: 'modern', label: '1900 to 2025', from: 1900, to: TO, model: 'IGRF' }),
      historic: Object.freeze({ id: 'historic', label: '1590 to 2025', from: FROM, to: TO, model: 'gufm1 + IGRF' }),
    }),
    /** Centred-dipole (geomagnetic) poles and dipole tilt, WMM2025 epoch 2025.0. */
    DIPOLE_2025: Object.freeze({ north: Object.freeze({ lat: 80.85, lng: -72.76 }), south: Object.freeze({ lat: -80.85, lng: 107.24 }), tiltDeg: 9.21 }),
    north: NORTH,
    south: SOUTH,
  });
});
