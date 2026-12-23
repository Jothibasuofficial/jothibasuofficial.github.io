/**
 * Cost maths: turns a simulated plan into the numbers a reviewer cares about.
 *
 *   estimateMs(nodes)   deterministic latency estimate from per-unit rates
 *   metrics(plan, coll) golden-rule ratio, grade, sort memory, index used, …
 *   compact / ms        display formatting shared by the UI and the tests
 *
 * The rates are illustrative (in-cache, single node) and only meant to rank
 * plans and show orders of magnitude, never to predict a real server.
 */
JB.module('pg.mongoArchitect.cost', (JB) => {
  const { SORT_LIMIT_BYTES, LARGE_COLLECTION, RATES, nodeMs, estimateMs } = JB.require('pg.mongoArchitect.parts.CostRates');
  const { compact, ms } = JB.require('pg.mongoArchitect.parts.CostFormat');

  /** nReturned : max(keys, docs) as a 0..1 ratio (1 = no wasted work). */
  function goldenRatio(nReturned, keys, docs) {
    const examined = Math.max(keys, docs);
    if (examined === 0) return 1;
    return Math.min(1, nReturned / examined);
  }
  const tierOf = (ratio) => (ratio >= 0.5 ? 'good' : ratio >= 0.05 ? 'ok' : 'bad');

  const SPEED = { A: 'Ultra fast', B: 'Fast', C: 'Needs work', D: 'Slow scan', F: 'Slow scan' };

  /** Everything the "golden rule check" panel shows, derived from a plan. */
  function metrics(plan, coll) {
    const nodes = plan.nodes;
    const t = plan.totals;
    const ratio = goldenRatio(t.nReturned, t.keysExamined, t.docsExamined);
    const collscan = nodes.some((n) => n.stage === 'COLLSCAN' && !n.inner);
    const sortNode = nodes.find((n) => n.stage === 'SORT');
    const unindexedJoin = nodes.some((n) => n.stage === 'LOOKUP' && !n.foreignIndexed);
    const sortBytes = sortNode ? sortNode.sortBytes : 0;
    let grade;
    if ((collscan && coll.docs > LARGE_COLLECTION) || unindexedJoin || sortBytes > SORT_LIMIT_BYTES) grade = 'F';
    else if (collscan) grade = 'D';
    else if (sortNode || ratio < 0.05) grade = 'C';
    else if (ratio < 0.5) grade = 'B';
    else grade = 'A';
    const ix = nodes.find((n) => n.stage === 'IXSCAN' && !n.inner);
    return {
      stages: nodes.filter((n) => !n.inner).length,
      nReturned: t.nReturned,
      keysExamined: t.keysExamined,
      docsExamined: t.docsExamined,
      examined: Math.max(t.keysExamined, t.docsExamined),
      wasted: Math.max(0, Math.max(t.keysExamined, t.docsExamined) - t.nReturned),
      ratio,
      tier: tierOf(ratio),
      estMs: plan.estMs,
      collscan,
      unindexedJoin,
      indexUsed: ix ? ix.indexName : 'none',
      covered: nodes.some((n) => n.stage === 'PROJECTION_COVERED'),
      sort: sortNode ? { bytes: sortBytes, limit: SORT_LIMIT_BYTES, pct: sortBytes / SORT_LIMIT_BYTES, docs: sortNode.input, topK: sortNode.limitAmount || null } : null,
      grade,
      speed: SPEED[grade],
    };
  }

  return { RATES, SORT_LIMIT_BYTES, LARGE_COLLECTION, nodeMs, estimateMs, goldenRatio, tierOf, metrics, compact, ms, SPEED };
});
