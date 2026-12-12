/** Unit tests for MongoQuery Architect: data/ + core/ (node --test mongo-architect/tests/). */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
['data/stages', 'data/presets', 'data/copy', 'core/literal', 'core/query-parser', 'core/cost', 'core/planner', 'core/advisor', 'core/architect']
  .forEach((f) => require('../js/' + f + '.js'));

const MA = JB.pg.mongoArchitect;
const { literal, queryParser, planner, cost, advisor, presets, stages, Architect } = MA;
const stagesOf = (r) => r.plan.nodes.filter((n) => !n.inner).map((n) => n.stage);
const node = (r, stage) => r.plan.nodes.find((n) => n.stage === stage && !n.inner);

test('data: presets are complete and every stage has review copy', () => {
  assert.equal(presets.PRESETS.length, 6);
  assert.deepEqual(presets.PRESETS.slice(0, 5).map((p) => p.id), ['ixscan_basic', 'collscan_warn', 'sort_agg', 'complex_lookup', 'compound_index']);
  presets.PRESETS.forEach((p) => {
    assert.ok(p.label && p.blurb && p.query && p.lesson, p.id);
    assert.doesNotThrow(() => queryParser.parse(p.query), p.id);
  });
  ['COLLSCAN', 'IXSCAN', 'FETCH', 'SORT', 'LIMIT', 'PROJECTION', 'LOOKUP'].forEach((s) => {
    const i = stages.info(s);
    assert.ok(i.title && i.meaning && i.verdict && i.action && i.glyph && i.tone, s);
  });
  assert.match(stages.info('WEIRD').title, /WEIRD Step Layer/);
  assert.equal(stages.family('PROJECTION_COVERED'), 'PROJECTION');
});

test('literal: tokenizer and relaxed-JSON parser', () => {
  assert.deepEqual(literal.parse("{ a: 1, 'b': \"x\", c: [1, -2.5, true, null,], }"), { a: 1, b: 'x', c: [1, -2.5, true, null] });
  const d = literal.parse('{ t: ISODate("2026-01-01"), r: /^jb/i, n: NumberLong(5), o: new Date("x") }');
  assert.equal(d.t.kind, 'date');
  assert.equal(d.r.kind, 'regex'); assert.equal(d.r.flags, 'i');
  assert.equal(d.n, 5);
  assert.equal(d.o.kind, 'date');
  const types = literal.tokenize('db.x.find({ a: 1 }) // hi').map((t) => t.type);
  assert.ok(types.includes('comment') && types.includes('number') && types.includes('ident'));
  assert.throws(() => literal.parse('{ a: }'), literal.ParseError);
  assert.throws(() => literal.parse('{ a: foo }'), /wrap text values in quotes/);
  assert.deepEqual(literal.lineCol('ab\ncd', 4), { line: 2, col: 2 });
});

test('parser: find chain with predicates, projection, sort, limit, skip, hint', () => {
  const q = queryParser.parse('db.users.find({ age: { $gte: 25, $lte: 35 }, status: "a", tags: { $in: [1, 2] }, name: /^J/ }, { _id: 0, name: 1 }).sort({ createdAt: -1 }).skip(10).limit(5).hint({ age: 1 })');
  assert.equal(q.collection, 'users');
  assert.equal(q.method, 'find');
  assert.deepEqual(q.predicates.map((p) => p.field + ':' + p.op), ['age:range', 'status:eq', 'tags:in', 'name:regex']);
  assert.equal(q.predicates[3].anchored, true);
  assert.deepEqual(q.sort, [{ field: 'createdAt', dir: -1 }]);
  assert.equal(q.limit, 5); assert.equal(q.skip, 10);
  assert.deepEqual(q.projection, { mode: 'include', include: ['name'], exclude: [], excludeId: true });
  assert.deepEqual(q.hint, { key: [['age', 1]] });
  assert.equal(queryParser.parse('db.users.findOne({ a: 1 })').limit, 1);
  assert.equal(queryParser.parse('db.getCollection("x").find({}).limit(0)').limit, null);
  assert.equal(queryParser.parse('db["x"].find({ $and: [{ a: 1 }, { b: 2 }] })').predicates.length, 2);
});

test('parser: aggregation prefix is pushed down, the rest stays in the pipeline', () => {
  const q = queryParser.parse(presets.byId('sort_agg').query);
  assert.equal(q.method, 'aggregate');
  assert.deepEqual(q.sort, [{ field: 'amount', dir: -1 }]);
  assert.equal(q.limit, 50);
  assert.equal(q.projection.mode, 'include');
  assert.deepEqual(q.pipeline, []);
  const l = queryParser.parse(presets.byId('complex_lookup').query);
  assert.deepEqual(l.pipeline.map((s) => s.type), ['LOOKUP', 'LIMIT']);
  assert.equal(l.pipeline[0].foreignField, '_id');
  assert.equal(l.limit, null);
});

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
