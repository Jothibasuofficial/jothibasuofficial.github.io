/** A query in one line. */
JB.module('pg.mongoArchitect.parts.QueryParserDescribe', () => {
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

  return { describe };
});
