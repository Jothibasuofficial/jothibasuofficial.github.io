/**
 * E2E: JS-Visualizer Pro. Run via `node tests/e2e/run.mjs js-visualize --shots`.
 * Drives every feature in the README inventory: presets, mode dialog (auto /
 * manual / cancel), stepping, scrubber, speed, language, editing + stale
 * badge, syntax errors, heap references, event-loop wheel, shortcuts,
 * persistence and the reset button.
 */
import setup from './e2e/setup.mjs';
import walkthrough from './e2e/walkthrough.mjs';
import controls from './e2e/controls.mjs';
import runtime from './e2e/runtime.mjs';
import errors from './e2e/errors.mjs';

export default async function (t) {
  for (const part of [setup, walkthrough, controls, runtime, errors]) await part(t);
}
