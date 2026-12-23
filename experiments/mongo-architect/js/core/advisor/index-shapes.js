/** Which index a query wants. */
JB.module('pg.mongoArchitect.parts.AdvisorIndexShapes', (JB) => {
  const planner = JB.require('pg.mongoArchitect.planner');

  /** Split a query into ESR buckets. */
  function esrParts(q) {
    const equality = [], range = [];
    q.predicates.forEach((p) => {
      if (p.field == null || p.op === 'other') return;
      if (p.op === 'eq' || p.op === 'in') equality.push(p.field);
      else range.push(p.field);
    });
    const sort = q.sort.filter((s) => !equality.includes(s.field)).map((s) => [s.field, s.dir]);
    return { equality, sort, range: range.filter((f) => !sort.some((s) => s[0] === f)) };
  }

  function shapes(parts) {
    const E = parts.equality.map((f) => [f, 1]);
    const S = parts.sort;
    const R = parts.range.map((f) => [f, 1]);
    const out = [{ order: 'ESR', key: E.concat(S, R) }];
    if (S.length && R.length) out.push({ order: 'ERS', key: E.concat(R, S) });
    return out.filter((s) => s.key.length);
  }

  /** Environment with one extra index on `coll`. */
  function withIndex(env, coll, key) {
    return {
      collection: env.collection,
      indexes: (name) => (name === coll ? env.indexes(name).concat([{ name: planner.keyName(key), key }]) : env.indexes(name)),
    };
  }

  const command = (coll, key) => 'db.' + coll + '.createIndex(' + planner.keyDoc(key) + ')';

  function rationale(order, parts, alt) {
    if (order === 'ERS') {
      return 'ESR would remove the in-memory sort, but nothing stops that scan early (no small limit), so it walks almost the whole ' + alt.sortField +
        ' range. The range on ' + parts.range.join(', ') + ' is selective, so Range-before-Sort examines far fewer keys and the remaining sort is small.';
    }
    const bits = [];
    if (parts.equality.length) bits.push('equality fields (' + parts.equality.join(', ') + ') first narrow the scan to one key range');
    if (parts.sort.length) bits.push('the sort field (' + parts.sort.map((s) => s[0]).join(', ') + ') next returns documents already ordered, so there is no in-memory SORT');
    if (parts.range.length) bits.push('range fields (' + parts.range.join(', ') + ') last still filter on index keys');
    const s = bits.join('; ');
    return s.charAt(0).toUpperCase() + s.slice(1) + '.';
  }

  return { esrParts, shapes, withIndex, command, rationale };
});
