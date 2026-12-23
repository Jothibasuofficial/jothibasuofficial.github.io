/** E2E: MERN Lifecycle Map. Run: node tests/e2e/run.mjs mern-lifecycle-map --shots */
import setup from './e2e/setup.mjs';
import playback from './e2e/playback.mjs';
import steps from './e2e/steps.mjs';
import scenarios from './e2e/scenarios.mjs';
import adapting from './e2e/adapting.mjs';

export default async function (t) {
  for (const part of [setup, playback, steps, scenarios, adapting]) await part(t);
}
