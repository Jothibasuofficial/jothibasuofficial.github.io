/**
 * E2E: Earth Axis Explorer. Run via `node tests/e2e/run.mjs earth-axis` (from experiments/).
 * Headless Chrome renders WebGL through SwiftShader at ~1-2 fps, so this spec waits on
 * app state (JB.pg.earthAxis.app) rather than on animation timing.
 */
import setup from './e2e/setup.mjs';
import globe from './e2e/globe.mjs';
import timeline from './e2e/timeline.mjs';
import layers from './e2e/layers.mjs';
import fallback from './e2e/fallback.mjs';

export default async function (t) {
  for (const part of [setup, globe, timeline, layers, fallback]) await part(t);
}
