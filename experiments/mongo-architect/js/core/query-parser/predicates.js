/** Conditions, sort and projection. */
JB.module('pg.mongoArchitect.parts.QueryParserPredicates', (JB) => {
  const { Special } = JB.require('pg.mongoArchitect.literal');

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

  return { isPlainObject, predicateFor, predicatesOf, sortOf, projectionOf, countArg };
});
