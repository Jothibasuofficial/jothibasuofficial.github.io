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
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.queryParser', function (JB) {
    const { Reader, ParseError, Special, parseValue } = JB.require('pg.mongoArchitect.literal');

    const RANGE_OPS = ['$gt', '$gte', '$lt', '$lte'];
    const OTHER_OPS = ['$elemMatch', '$all', '$size', '$type', '$mod', '$bitsAllSet', '$bitsAnySet', '$geoWithin', '$near', '$text'];

    const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Special);
    const isRegex = (v) => v instanceof Special && v.kind === 'regex';
    const fmtVal = (v) => (v instanceof Special ? v.toString() : JSON.stringify(v));

    /** Classify the condition on one field into a predicate. */
    function predicateFor(field, cond) {
      if (isRegex(cond)) return { field, op: 'regex', anchored: /^\^/.test(cond.value), display: cond.toString() };
      if (!isPlainObject(cond)) return { field, op: 'eq', display: fmtVal(cond) };
      const keys = Object.keys(cond);
      if (!keys.length || !keys.every((k) => k.startsWith('$'))) return { field, op: 'eq', display: fmtVal(cond) };
      if ('$eq' in cond) return { field, op: 'eq', display: fmtVal(cond.$eq) };
      if ('$in' in cond) {
        const values = Array.isArray(cond.$in) ? cond.$in : [cond.$in];
        return values.length === 1 ? { field, op: 'eq', display: fmtVal(values[0]) } : { field, op: 'in', values: values.length, display: '$in[' + values.length + ']' };
      }
      if (keys.some((k) => RANGE_OPS.includes(k))) {
        const parts = keys.filter((k) => RANGE_OPS.includes(k)).map((k) => k + ' ' + fmtVal(cond[k]));
        return { field, op: 'range', display: parts.join(', ') };
      }
      if ('$regex' in cond) { const src = cond.$regex instanceof Special ? cond.$regex.value : String(cond.$regex); return { field, op: 'regex', anchored: /^\^/.test(src), display: '/' + src + '/' }; }
      if ('$ne' in cond || '$nin' in cond || '$not' in cond) return { field, op: 'ne', display: keys.join(', ') };
      if ('$exists' in cond) return { field, op: 'exists', display: '$exists ' + fmtVal(cond.$exists) };
      return { field, op: 'other', display: keys.join(', ') };
    }

    /** Flatten a filter document into predicates ($and is flattened; $or/$expr/... are kept opaque). */
    function predicatesOf(filter, notes) {
      const out = [];
      if (!isPlainObject(filter)) return out;
      Object.keys(filter).forEach((k) => {
        const v = filter[k];
        if (k === '$and' && Array.isArray(v)) { v.forEach((sub) => predicatesOf(sub, notes).forEach((p) => out.push(p))); return; }
        if (k.startsWith('$')) {
          out.push({ field: null, op: 'other', operator: k, display: k });
          if (notes) notes.push(k + ' is simulated as a filter applied after the scan (real MongoDB can plan each $or branch with its own index).');
          return;
        }
        out.push(predicateFor(k, v));
      });
      // one predicate per field: the most index-friendly wins (eq > in > range > rest)
      const RANK = { eq: 0, in: 1, range: 2, regex: 3, exists: 4, ne: 5, other: 6 };
      const byField = new Map();
      const merged = [];
      out.forEach((p) => {
        if (p.field == null) { merged.push(p); return; }
        const cur = byField.get(p.field);
        if (!cur) { byField.set(p.field, p); merged.push(p); return; }
        if (RANK[p.op] < RANK[cur.op]) { merged[merged.indexOf(cur)] = p; byField.set(p.field, p); }
      });
      return merged;
    }

    function sortOf(spec, r, tok) {
      if (!isPlainObject(spec)) r.fail('sort() expects an object such as { createdAt: -1 }', tok);
      return Object.keys(spec).filter((f) => typeof spec[f] === 'number').map((field) => ({ field, dir: spec[field] < 0 ? -1 : 1 }));
    }

    function projectionOf(spec) {
      if (!isPlainObject(spec) || !Object.keys(spec).length) return null;
      const include = [], exclude = [];
      let excludeId = false;
      Object.keys(spec).forEach((k) => {
        const v = spec[k];
        const off = v === 0 || v === false;
        if (k === '_id') { excludeId = off; return; }
        (off ? exclude : include).push(k);
      });
      return { mode: include.length ? 'include' : 'exclude', include, exclude, excludeId };
    }

    function countArg(v, name, r, tok) {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || Math.floor(v) !== v) r.fail(name + ' expects a non-negative whole number', tok);
      return v;
    }

    function postStage(name, spec, r, tok, notes) {
      switch (name) {
        case '$lookup':
          if (!isPlainObject(spec) || !spec.from) r.fail('$lookup needs at least { from, localField, foreignField, as }', tok);
          if (spec.pipeline && !spec.foreignField) notes.push('$lookup with a sub-pipeline is simulated as an unindexed join.');
          return { type: 'LOOKUP', from: String(spec.from), localField: spec.localField != null ? String(spec.localField) : null, foreignField: spec.foreignField != null ? String(spec.foreignField) : null, as: spec.as != null ? String(spec.as) : 'joined' };
        case '$limit': return { type: 'LIMIT', n: countArg(spec, '$limit', r, tok) };
        case '$skip': return { type: 'SKIP', n: countArg(spec, '$skip', r, tok) };
        case '$sort': return { type: 'SORT', sort: sortOf(spec, r, tok) };
        case '$match': return { type: 'MATCH', predicates: predicatesOf(spec, notes) };
        case '$group': return { type: 'GROUP', by: isPlainObject(spec) ? spec._id : null };
        case '$count': return { type: 'GROUP', by: null, count: true };
        case '$unwind': return { type: 'UNWIND', path: typeof spec === 'string' ? spec : isPlainObject(spec) ? spec.path : null };
        case '$project': case '$addFields': case '$set': case '$unset': return { type: 'PROJECTION', fields: isPlainObject(spec) ? Object.keys(spec) : [] };
        default:
          notes.push(name + ' is shown as a generic pipeline stage.');
          return { type: name.replace(/^\$/, '').toUpperCase() };
      }
    }

    /** Fold an aggregation pipeline into the find-layer query + remaining stages. */
    function applyPipeline(q, stages, r, tok) {
      if (!Array.isArray(stages)) r.fail('aggregate() expects an array of stages: aggregate([ { $match: … } ])', tok);
      let prefix = true;
      stages.forEach((st) => {
        if (!isPlainObject(st) || Object.keys(st).length !== 1) r.fail('Each pipeline stage must be an object with exactly one $stage key', tok);
        const name = Object.keys(st)[0];
        const spec = st[name];
        if (!name.startsWith('$')) r.fail('Unknown pipeline stage "' + name + '" (stages start with $)', tok);
        if (prefix) {
          const clean = q.limit == null && !q.skip && !q.projection;
          if (name === '$match' && clean) { predicatesOf(spec, q.notes).forEach((p) => q.predicates.push(p)); return; }
          if (name === '$sort' && clean && !q.sort.length) { q.sort = sortOf(spec, r, tok); return; }
          if (name === '$skip' && q.limit == null) { q.skip += countArg(spec, '$skip', r, tok); return; }
          if (name === '$limit') { const n = countArg(spec, '$limit', r, tok); q.limit = q.limit == null ? n : Math.min(q.limit, n); return; }
          if (name === '$project' && !q.projection) { q.projection = projectionOf(spec); return; }
          prefix = false;
        }
        q.pipeline.push(postStage(name, spec, r, tok, q.notes));
      });
    }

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

    /** One-line human summary of a parsed query. */
    function describe(q) {
      const parts = [q.method + ' on ' + q.collection];
      const f = q.predicates.filter((p) => p.field).map((p) => p.field);
      parts.push(f.length ? 'filter ' + f.join(', ') : 'no filter');
      if (q.sort.length) parts.push('sort ' + q.sort.map((s) => s.field + (s.dir < 0 ? ' ↓' : ' ↑')).join(', '));
      if (q.limit != null) parts.push('limit ' + q.limit);
      if (q.skip) parts.push('skip ' + q.skip);
      if (q.pipeline.length) parts.push(q.pipeline.length + ' pipeline stage' + (q.pipeline.length > 1 ? 's' : ''));
      return parts.join(' · ');
    }

    return { parse, describe, predicatesOf, predicateFor, projectionOf, ParseError };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
