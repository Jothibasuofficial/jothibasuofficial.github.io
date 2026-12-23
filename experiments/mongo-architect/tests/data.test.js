/** Unit tests: mongo-architect, data. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { queryParser, presets, stages, literal } = require('./support');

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
