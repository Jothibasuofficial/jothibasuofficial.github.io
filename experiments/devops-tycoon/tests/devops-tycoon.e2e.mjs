/**
 * E2E: DevOps Load Simulator. Run: node tests/e2e/run.mjs devops-tycoon [--shots]  (from experiments/)
 * Drives every inventory feature through the real UI (clicks + shortcuts); uses the
 * exposed app (JB.pg.devopsTycoon.app) only to fast-forward time or force edge states.
 */
import setup from './e2e/setup.mjs';
import briefing from './e2e/briefing.mjs';
import targets from './e2e/targets.mjs';
import commands from './e2e/commands.mjs';
import incidents from './e2e/incidents.mjs';
import results from './e2e/results.mjs';
import leaderboard from './e2e/leaderboard.mjs';

export default async function (t) {
  for (const part of [setup, briefing, targets, commands, incidents, results, leaderboard]) await part(t);
}
