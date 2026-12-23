/**
 * E2E: Transformer Attention Map. Drives every feature in the README inventory.
 *   node tests/e2e/run.mjs attention-sandbox --shots
 */
import setup from './e2e/setup.mjs';
import pipeline from './e2e/pipeline.mjs';
import tokens from './e2e/tokens.mjs';
import focus from './e2e/focus.mjs';
import settings from './e2e/settings.mjs';
import persistence from './e2e/persistence.mjs';
import log from './e2e/log.mjs';

export default async function (t) {
  for (const part of [setup, pipeline, tokens, focus, settings, persistence, log]) await part(t);
}
