/** Unit tests: mongo-architect, parser. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { queryParser, planner, Architect, stagesOf, node } = require('./support');

test('parser: friendly errors with positions', () => {
  const bad = (src, re) => { try { queryParser.parse(src); assert.fail('should throw: ' + src); } catch (e) { assert.ok(e instanceof queryParser.ParseError, String(e)); assert.match(e.message, re); assert.ok(e.pos >= 0); } };
  bad('', /empty/);
  bad('users.find({})', /start with "db\."/);
  bad('db.users.remove({})', /Unsupported method \.remove/);
  bad('db.users.limit(5)', /Start with \.find/);
  bad('db.users.find({ a: 1 )', /Expected "," or "}"/);
  bad('db.users.find({}).limit(-1)', /non-negative whole number/);
  bad('db.users.aggregate([{ $limit: 1, $skip: 2 }])', /exactly one \$stage/);
  bad('db.users.find({}) extra', /after the query/);
});

test('planner: providesSort honours equality prefixes and direction', () => {
  const pb = new Map([['a', { op: 'eq' }]]);
  assert.deepEqual(planner.providesSort([['a', 1], ['b', -1]], [{ field: 'b', dir: -1 }], pb), { ok: true, direction: 'forward' });
  assert.deepEqual(planner.providesSort([['a', 1], ['b', -1]], [{ field: 'b', dir: 1 }], pb), { ok: true, direction: 'backward' });
  assert.equal(planner.providesSort([['a', 1], ['c', 1], ['b', 1]], [{ field: 'b', dir: 1 }], new Map([['a', { op: 'eq' }], ['c', { op: 'range' }]])).ok, false);
  assert.equal(planner.keyName([['rating', -1], ['price', 1]]), 'rating_-1_price_1');
  assert.equal(planner.keyDoc([['a', 1], ['b', -1]]), '{ a: 1, b: -1 }');
});

test('preset plans match the expected explain trees (behaviour parity)', () => {
  const A = new Architect();
  let r = A.loadPreset('ixscan_basic');
  assert.deepEqual(stagesOf(r), ['PROJECTION', 'LIMIT', 'FETCH', 'IXSCAN']);
  assert.equal(r.metrics.indexUsed, 'email_1_status_1');
  assert.equal(r.metrics.nReturned, 1);
  assert.equal(r.metrics.speed, 'Ultra fast');

  r = A.loadPreset('collscan_warn');
  assert.deepEqual(stagesOf(r), ['SORT', 'COLLSCAN']);
  assert.equal(node(r, 'COLLSCAN').docsExamined, 1200000);
  assert.equal(r.metrics.nReturned, 48200);
  assert.equal(r.metrics.indexUsed, 'none');
  assert.equal(r.metrics.speed, 'Slow scan');
  assert.equal(r.findings[0].level, 'danger');

  r = A.loadPreset('sort_agg');
  assert.deepEqual(stagesOf(r), ['PROJECTION', 'SORT', 'FETCH', 'IXSCAN']);
  assert.equal(node(r, 'SORT').limitAmount, 50);
  assert.equal(node(r, 'FETCH').docsExamined, 8400);

  r = A.loadPreset('complex_lookup');
  assert.deepEqual(stagesOf(r), ['LIMIT', 'LOOKUP', 'FETCH', 'IXSCAN']);
  assert.equal(node(r, 'LOOKUP').foreignIndexed, true);
  assert.equal(r.plan.nodes.filter((n) => n.inner).length, 1);
  assert.equal(node(r, 'IXSCAN').keysExamined, 100, 'LIMIT 100 above streaming stages stops the scan early');

  r = A.loadPreset('compound_index');
  assert.deepEqual(stagesOf(r), ['SORT', 'FETCH', 'IXSCAN']);
  assert.equal(r.metrics.indexUsed, 'category_1_price_1_rating_-1');

  r = A.loadPreset('covered_query');
  assert.deepEqual(stagesOf(r), ['PROJECTION_COVERED', 'IXSCAN']);
  assert.equal(r.metrics.docsExamined, 0);
  assert.equal(r.metrics.covered, true);
});
