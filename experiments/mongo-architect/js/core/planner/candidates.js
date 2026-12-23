/** What an index can do for a query. */
JB.module('pg.mongoArchitect.parts.PlannerCandidates', (JB) => {
  const { product, providesSort, isCovered } = JB.require('pg.mongoArchitect.parts.PlannerEstimates');

  /** How an index would serve the query, or null when the planner would not consider it. */
  function analyzeIndex(ix, q, predBy, stats, force) {
    const fields = ix.key.map((k) => k[0]);
    const sortInfo = providesSort(ix.key, q.sort, predBy);
    if (!predBy.has(fields[0]) && !sortInfo.ok && !force) return null;
    const bounded = [];
    for (let i = 0; i < fields.length; i++) {
      const p = predBy.get(fields[i]);
      if (!p) break;
      if (p.op === 'eq' || p.op === 'in') { bounded.push(p); continue; }
      if (p.op === 'range' || (p.op === 'regex' && p.anchored)) bounded.push(p);
      break;
    }
    const inIndex = q.predicates.filter((p) => p.field != null && fields.includes(p.field));
    const residual = q.predicates.filter((p) => p.field == null || !fields.includes(p.field));
    return {
      type: 'IXSCAN', index: ix, sortInfo,
      keysSel: product(bounded, stats),
      keyFilteredSel: product(inIndex, stats),
      bounded: bounded.map((p) => p.field),
      keyFilter: inIndex.filter((p) => !bounded.includes(p)).map((p) => p.field),
      residual: residual.map((p) => p.field || p.operator),
      covered: isCovered(ix.key, q),
    };
  }

  return { analyzeIndex };
});
