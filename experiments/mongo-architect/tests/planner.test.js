/** Unit tests: mongo-architect, planner. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { Architect, stagesOf, node, cost } = require('./support');

test('planner: hint, collection scan with limit, skip and pipeline stages', () => {
  const A = new Architect();
  A.loadPreset('ixscan_basic');
  A.setText('db.users.find({ status: "active" }).limit(10)');
  let r = A.analyze();
  assert.deepEqual(stagesOf(r), ['LIMIT', 'COLLSCAN']);
  assert.ok(node(r, 'COLLSCAN').docsExamined <= 15, 'a LIMIT above a COLLSCAN stops the scan early');
  A.setText('db.users.find({ email: "x" }).hint({ $natural: 1 })');
  assert.deepEqual(stagesOf(A.analyze()), ['COLLSCAN']);
  A.setText('db.users.find({ age: { $gt: 1 } }).hint("email_1_status_1")');
  r = A.analyze();
  assert.equal(r.metrics.indexUsed, 'email_1_status_1');
  A.setText('db.users.find({}).sort({ x: 1 }).skip(20).limit(10)');
  r = A.analyze();
  assert.deepEqual(stagesOf(r), ['SKIP', 'SORT', 'COLLSCAN']);
  assert.equal(r.metrics.nReturned, 10);
  A.setText('db.orders.aggregate([{ $match: { status: "shipped" } }, { $group: { _id: "$customer" } }, { $count: "n" }])');
  r = A.analyze();
  assert.deepEqual(stagesOf(r), ['GROUP', 'GROUP', 'COLLSCAN']);
  assert.equal(r.metrics.nReturned, 1);
});

test('explain JSON has the MongoDB shape', () => {
  const A = new Architect();
  A.loadPreset('sort_agg');
  const e = A.explain();
  assert.equal(e.simulated, true);
  assert.equal(e.queryPlanner.namespace, 'db.orders');
  assert.equal(e.queryPlanner.winningPlan.stage, 'PROJECTION');
  assert.equal(e.queryPlanner.winningPlan.inputStage.stage, 'SORT');
  assert.equal(e.executionStats.totalDocsExamined, 8400);
  assert.equal(e.executionStats.executionStages.inputStage.inputStage.inputStage.keysExamined, 8400);
  assert.ok(e.queryPlanner.rejectedPlans.length >= 1);
  assert.doesNotThrow(() => JSON.stringify(e));
});

test('cost: deterministic estimates, ratios and formatting', () => {
  assert.equal(cost.goldenRatio(10, 0, 0), 1);
  assert.equal(cost.goldenRatio(1, 100, 10), 0.01);
  assert.equal(cost.tierOf(0.6), 'good'); assert.equal(cost.tierOf(0.1), 'ok'); assert.equal(cost.tierOf(0.01), 'bad');
  assert.equal(cost.compact(1200000), '1.2M');
  assert.equal(cost.compact(48200), '48.2k');
  assert.equal(cost.compact(858), '858');
  assert.equal(cost.compact(8400), '8,400');
  assert.equal(cost.ms(0.05), '<0.1 ms');
  assert.equal(cost.ms(2.44), '2.4 ms');
  assert.equal(cost.ms(1120), '1.12 s');
  const A = new Architect();
  const a = A.loadPreset('collscan_warn').metrics.estMs;
  const b = new Architect().loadPreset('collscan_warn').metrics.estMs;
  assert.equal(a, b, 'deterministic');
  assert.ok(a > 500 && a < 3000);
});
