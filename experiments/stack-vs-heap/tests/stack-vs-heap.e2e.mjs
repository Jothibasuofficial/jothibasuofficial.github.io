/**
 * E2E: Stack vs Heap Arena. Drives every feature in the README inventory.
 *   node tests/e2e/run.mjs stack-vs-heap --shots
 */
import setup from './e2e/setup.mjs';
import stepping from './e2e/stepping.mjs';
import heap from './e2e/heap.mjs';
import collector from './e2e/collector.mjs';
import calls from './e2e/calls.mjs';
import editor from './e2e/editor.mjs';

export default async function (t) {
  for (const part of [setup, stepping, heap, collector, calls, editor]) await part(t);
}
