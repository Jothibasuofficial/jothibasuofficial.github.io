/**
 * E2E: MongoQuery Architect. Drives every feature in the README inventory.
 * Run: node tests/e2e/run.mjs mongo-architect --shots   (from experiments/)
 */
import setup from './e2e/setup.mjs';
import plan from './e2e/plan.mjs';
import examples from './e2e/examples.mjs';
import view from './e2e/view.mjs';
import queries from './e2e/queries.mjs';
import adapting from './e2e/adapting.mjs';

export default async function (t) {
  for (const part of [setup, plan, examples, view, queries, adapting]) await part(t);
}
