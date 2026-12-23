/**
 * Scenarios: each is one request travelling React → HTTPS → Express → MongoDB
 * and back. A step is pure data; js/core/world.js turns "time t" into what the
 * map, panels and logs show, so playback, stepping and scrubbing all agree.
 *
 * Step fields
 *   id, kind (see nodes.KINDS), node (tier that handles it; transit steps use `to`), duration (ms)
 *   title, insight (teaching copy), log { text, level: info|ok|warn|err }
 *   code [first, last]   1-based lines of `scenario.code` to highlight
 *   payload { label, json } or { label, live: 'form' } (current form state, secrets masked)
 *   kind extras: type { field, text }, transit { from, to, dir: request|response|error, label },
 *                handle { stage, status?, statusText? }, render { outcome: success|error, message, detail }
 */
JB.module('pg.mernLifecycleMap.scenarios', (JB) => {
  const { register } = JB.require('pg.mernLifecycleMap.parts.ScenariosRegister');
  const { profile } = JB.require('pg.mernLifecycleMap.parts.ScenariosProfile');
  const { duplicate } = JB.require('pg.mernLifecycleMap.parts.ScenariosDuplicate');

  const SCENARIOS = [register, profile, duplicate];
  SCENARIOS.byId = (id) => SCENARIOS.find((s) => s.id === id) || null;
  return SCENARIOS;
});
