/**
 * E2E: OSI Model Explorer. Run via `node tests/e2e/run.mjs osi-model --shots`.
 * Drives every feature in the README inventory: layer cards, ladders, playback
 * (play / pause / step / scrub / reset / speed), encapsulation + decapsulation,
 * the fiber link, scenarios, inspector, IP lookup, shortcuts, persistence, theme
 * repaint and reduced motion.
 */
import setup from './e2e/setup.mjs';
import layers from './e2e/layers.mjs';
import encapsulation from './e2e/encapsulation.mjs';
import transit from './e2e/transit.mjs';
import scenarios from './e2e/scenarios.mjs';
import adapting from './e2e/adapting.mjs';

export default async function (t) {
  for (const part of [setup, layers, encapsulation, transit, scenarios, adapting]) await part(t);
}
