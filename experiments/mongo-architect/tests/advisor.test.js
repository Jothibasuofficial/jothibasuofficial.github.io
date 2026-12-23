/** Unit tests: mongo-architect, advisor. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { queryParser, advisor, Architect, stagesOf, node } = require('./support');

test('advisor: ESR advice is verified by the planner and fixes the plan', () => {
  const A = new Architect();
  A.loadPreset('compound_index');
  const a = A.result.advice[0];
  assert.equal(a.command, 'db.products.createIndex({ category: 1, rating: -1, price: 1 })');
  assert.equal(a.order, 'ESR');
  assert.equal(a.satisfied, false);
  const applied = A.applyAdvice();
  assert.equal(applied.index.name, 'category_1_rating_-1_price_1');
  assert.deepEqual(stagesOf(A.result), ['LIMIT', 'FETCH', 'IXSCAN']);
  assert.ok(A.result.metrics.keysExamined < 50);
  assert.equal(A.result.metrics.grade, 'A');
  assert.equal(A.result.advice[0].satisfied, true);
  assert.equal(A.applyAdvice(), null, 'nothing left to apply');

  A.loadPreset('collscan_warn');
  const c = A.result.advice[0];
  assert.equal(c.order, 'ERS', 'no limit + selective range: range-before-sort wins and the rationale says why');
  assert.match(c.rationale, /Range-before-Sort/);
  A.applyAdvice();
  assert.ok(!stagesOf(A.result).includes('COLLSCAN'));
  assert.deepEqual(advisor.esrParts(queryParser.parse('db.c.find({ a: 1, b: { $gt: 1 } }).sort({ c: 1 })')), { equality: ['a'], sort: [['c', 1]], range: ['b'] });
});

test('advisor: unindexed $lookup is flagged and fixable on the joined collection', () => {
  const A = new Architect();
  A.loadPreset('complex_lookup');
  A.setText(A.text.replace('"_id"', '"legacyId"'));
  const r = A.analyze();
  const lk = node(r, 'LOOKUP');
  assert.equal(lk.foreignIndexed, false);
  assert.equal(lk.lookupDocs, 100 * 1200000);
  assert.equal(r.metrics.grade, 'F');
  assert.ok(r.findings.some((f) => /Unindexed \$lookup/.test(f.title)));
  const adv = r.advice.find((x) => x.kind === 'lookup');
  assert.equal(adv.command, 'db.users.createIndex({ legacyId: 1 })');
  A.createIndex('users', adv.key);
  assert.equal(node(A.result, 'LOOKUP').foreignIndexed, true);
});

test('engine: index toggling, reset, events and parse errors', () => {
  const A = new Architect();
  const seen = [];
  A.on('result', (e) => seen.push(e.reason));
  A.on('error', (e) => seen.push('error:' + e.error.message));
  A.loadPreset('ixscan_basic');
  assert.equal(A.toggleIndex('users', '_id_'), null, '_id_ cannot be dropped');
  assert.equal(A.toggleIndex('users', 'email_1_status_1'), false);
  assert.deepEqual(stagesOf(A.result), ['PROJECTION', 'LIMIT', 'COLLSCAN']);
  A.resetIndexes();
  assert.equal(A.result.metrics.indexUsed, 'email_1_status_1');
  assert.equal(A.createIndex('users', [['email', 1], ['status', 1]]).created, false, 'duplicate index is a no-op');
  A.setText('db.users.find({ a: ');
  assert.equal(A.analyze(), null);
  assert.ok(A.error instanceof queryParser.ParseError);
  assert.equal(A.isCustom, true);
  assert.deepEqual(seen.slice(0, 3), ['preset', 'drop', 'reset']);
  assert.match(seen[seen.length - 1], /^error:/);
  assert.deepEqual(A.touched(), ['users']);
});
