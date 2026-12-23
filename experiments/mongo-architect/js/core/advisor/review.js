/** A plain review of a plan. */
JB.module('pg.mongoArchitect.parts.AdvisorReview', (JB) => {
  const cost = JB.require('pg.mongoArchitect.cost');
  const { compact } = cost;
  const { formatBytes } = JB.require('math');

  /** Ordered review findings (most severe first). */
  function review(plan, m) {
    const f = [];
    const coll = plan.collection;
    const stats = plan.stats;
    if (m.collscan) {
      f.push({ level: stats.docs > cost.LARGE_COLLECTION ? 'danger' : 'warning', title: 'Collection scan on ' + coll,
        text: 'Reads all ' + compact(stats.docs) + ' documents to return ' + compact(m.nReturned) + '. Work grows linearly with the collection, so this slows down every day the data grows. Add an index that matches the filter.' });
    }
    plan.nodes.filter((n) => n.stage === 'LOOKUP' && !n.foreignIndexed).forEach((n) => {
      f.push({ level: 'danger', title: 'Unindexed $lookup into ' + n.from,
        text: 'Each of the ' + compact(n.input) + ' joined documents scans ' + compact(n.foreignDocs) + ' ' + n.from + ' documents (' + compact(n.lookupDocs) + ' reads in total). Index ' + n.from + '.' + (n.foreignField || 'the join field') + '.' });
    });
    if (m.sort) {
      const over = m.sort.bytes > m.sort.limit;
      f.push({ level: over ? 'danger' : 'warning', title: 'Blocking in-memory sort' + (m.sort.topK ? ' (top-' + m.sort.topK + ')' : ''),
        text: 'Sorts ' + compact(m.sort.docs) + ' documents in RAM, about ' + formatBytes(m.sort.bytes) + ' of the 100 MB limit' + (over ? '. It must spill to disk (or fail without allowDiskUse on older versions).' : '. Results cannot stream until the sort finishes.') + ' An index that matches the sort removes this stage.' });
    }
    if (!m.collscan && m.ratio < 0.05 && m.examined > 100) {
      f.push({ level: 'warning', title: 'Examines ' + compact(Math.round(m.examined / Math.max(1, m.nReturned))) + '× more than it returns',
        text: compact(m.examined) + ' keys/documents read for ' + compact(m.nReturned) + ' results. The index is used, but its field order does not match the query shape.' });
    }
    if (plan.query.skip > 1000) f.push({ level: 'warning', title: 'Deep skip()', text: 'skip(' + compact(plan.query.skip) + ') still reads every skipped document. Prefer range-based pagination.' });
    if (plan.query.predicates.some((p) => p.op === 'regex' && !p.anchored)) f.push({ level: 'info', title: 'Unanchored regex', text: 'A regex without ^ cannot use tight index bounds; it checks every key in range.' });
    if (plan.query.limit == null && m.nReturned > cost.LARGE_COLLECTION && plan.query.method !== 'aggregate') f.push({ level: 'info', title: 'Large unbounded result', text: 'Returns ' + compact(m.nReturned) + ' documents in one go. Paginate with limit() so clients get the first page fast.' });
    if (m.covered) f.push({ level: 'success', title: 'Covered query', text: 'Answered entirely from index keys: zero documents fetched.' });
    plan.notes.forEach((n) => f.push({ level: 'info', title: 'Simulation note', text: n }));
    if (!f.some((x) => x.level === 'danger' || x.level === 'warning')) {
      f.unshift({ level: 'success', title: 'Looks clean', text: 'Code architecture looks clean! Index filters are active and resolving documents accurately.' });
    }
    const order = { danger: 0, warning: 1, success: 2, info: 3 };
    return f.sort((a, b) => order[a.level] - order[b.level]);
  }

  return { review };
});
