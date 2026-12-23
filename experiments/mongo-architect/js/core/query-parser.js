/**
 * Query parser: turns a mongo-shell snippet into a normalised query shape.
 *
 *   db.users.find({ age: { $gte: 25 } }, { name: 1 }).sort({ createdAt: -1 }).limit(10)
 *   db.orders.aggregate([{ $match: … }, { $sort: … }, { $limit: 50 }, { $lookup: … }])
 *
 * Output (pure data, no DOM):
 *   { collection, method, predicates: [{ field, op, … }], sort: [{ field, dir }],
 *     limit, skip, projection: { mode, include, exclude, excludeId } | null,
 *     hint, pipeline: [post-cursor stages], notes: [] }
 *
 * Leading $match / $sort / $skip / $limit / $project stages are pushed down into
 * the find layer, as MongoDB's aggregation optimiser does; later stages stay
 * in `pipeline` and run on the documents the find layer produces.
 */
JB.module('pg.mongoArchitect.queryParser', (JB) => {
  const { Reader, ParseError, parseValue } = JB.require('pg.mongoArchitect.literal');
  const { isPlainObject, predicatesOf, sortOf, countArg, projectionOf, predicateFor } = JB.require('pg.mongoArchitect.parts.QueryParserPredicates');
  const { applyPipeline } = JB.require('pg.mongoArchitect.parts.QueryParserPipeline');
  const { describe } = JB.require('pg.mongoArchitect.parts.QueryParserDescribe');

  const METHODS = ['find', 'findOne', 'aggregate', 'sort', 'limit', 'skip', 'hint', 'projection', 'project', 'explain', 'toArray', 'pretty'];

  /** Parse a full shell statement. Throws ParseError with a character position. */
  function parse(text) {
    const src = String(text == null ? '' : text);
    const r = new Reader(src);
    if (r.eof()) r.fail('The query is empty. Start with db.<collection>.find(…) or .aggregate([…])');
    const dbTok = r.peek();
    if (!dbTok || dbTok.type !== 'ident' || dbTok.value !== 'db') r.fail('Queries start with "db." (for example db.users.find({}))', dbTok);
    r.next();
    let collection;
    if (r.is('punct', '[')) { r.next(); collection = r.expect('string', undefined, 'a collection name in quotes').value; r.expect('punct', ']'); }
    else {
      r.expect('punct', '.', '"." after db');
      const c = r.expect('ident', undefined, 'a collection name');
      if (c.value === 'getCollection') { r.expect('punct', '('); collection = r.expect('string', undefined, 'a collection name in quotes').value; r.expect('punct', ')'); }
      else collection = c.value;
    }
    const q = { collection, method: null, predicates: [], sort: [], limit: null, skip: 0, projection: null, hint: null, pipeline: [], notes: [] };
    let calls = 0;
    while (r.is('punct', '.')) {
      r.next();
      const m = r.expect('ident', undefined, 'a method name');
      if (!METHODS.includes(m.value)) r.fail('Unsupported method .' + m.value + '(): use find, findOne, aggregate, sort, limit, skip, hint or projection', m);
      r.expect('punct', '(', '"(" after .' + m.value);
      const args = [];
      while (!r.is('punct', ')')) {
        if (r.eof()) r.fail('Missing ")" to close .' + m.value + '(', m);
        args.push(parseValue(r));
        if (!r.is('punct', ',')) break;
        r.next();
      }
      r.expect('punct', ')', '")" to close .' + m.value + '(');
      const name = m.value;
      if (calls === 0 && !['find', 'findOne', 'aggregate'].includes(name)) r.fail('Start with .find(…), .findOne(…) or .aggregate([…])', m);
      if (calls > 0 && ['find', 'findOne', 'aggregate'].includes(name)) r.fail('.' + name + '() can only be called once, first', m);
      calls++;
      if (name === 'find' || name === 'findOne') {
        q.method = name;
        if (args[0] != null && !isPlainObject(args[0])) r.fail(name + '() expects a filter object as its first argument', m);
        q.predicates = predicatesOf(args[0] || {}, q.notes);
        if (args[1] != null) q.projection = projectionOf(args[1]);
        if (name === 'findOne') q.limit = 1;
      } else if (name === 'aggregate') {
        q.method = 'aggregate';
        applyPipeline(q, args[0], r, m);
      } else if (name === 'sort') {
        if (q.method === 'aggregate') r.fail('.sort() is a cursor method for find(); use a $sort stage in aggregate', m);
        q.sort = sortOf(args[0], r, m);
      } else if (name === 'limit') {
        if (q.method === 'aggregate') r.fail('Use a $limit stage inside aggregate([…])', m);
        const n = countArg(args[0], '.limit()', r, m);
        q.limit = n === 0 ? null : n; // limit(0) means "no limit" in MongoDB
      } else if (name === 'skip') {
        q.skip = countArg(args[0], '.skip()', r, m);
      } else if (name === 'hint') {
        const h = args[0];
        q.hint = typeof h === 'string' ? { name: h } : isPlainObject(h) ? (h.$natural ? { natural: true } : { key: Object.keys(h).map((f) => [f, h[f] < 0 ? -1 : 1]) }) : null;
      } else if (name === 'projection' || name === 'project') {
        q.projection = projectionOf(args[0]);
      }
    }
    if (r.is('punct', ';')) r.next();
    if (!calls) r.fail('Call a method on the collection, e.g. db.' + collection + '.find({})');
    if (!r.eof()) r.fail('Unexpected "' + String(r.peek().raw || r.peek().value) + '" after the query', r.peek());
    return q;
  }

  return { parse, describe, predicatesOf, predicateFor, projectionOf, ParseError };
});
