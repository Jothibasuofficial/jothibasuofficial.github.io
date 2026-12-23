/**
 * Planner: a small, deterministic model of MongoDB's query planner.
 *
 *   plan(query, env) -> { root, nodes, totals, estMs, winner, candidates, notes }
 *
 * 1. Enumerate candidate access paths: COLLSCAN plus every enabled index whose
 *    leading field has a predicate or that can provide the requested sort.
 * 2. For each, build the stage chain bottom-up (IXSCAN/COLLSCAN, FETCH, SORT,
 *    SKIP, LIMIT, PROJECTION, then post-cursor pipeline stages) with "full"
 *    cardinalities from collection statistics.
 * 3. Propagate demand top-down: stages pull documents one at a time, so a LIMIT
 *    above non-blocking stages lets the scan stop early, while a blocking SORT
 *    or $group must read all of its input.
 * 4. Pick the cheapest candidate by estimated cost (cost.js). Real MongoDB races
 *    candidates in a short trial run instead; the cost model is the simplified,
 *    explainable stand-in.
 *
 * env = { collection(name) -> { docs, avgObjSize, sel }, indexes(name) -> [{ name, key: [[field, dir]] }] }
 */
JB.module('pg.mongoArchitect.planner', (JB) => {
  const { analyzeIndex } = JB.require('pg.mongoArchitect.parts.PlannerCandidates');
  const { build } = JB.require('pg.mongoArchitect.parts.PlannerTree');
  const { DEFAULT_SEL, keyDoc } = JB.require('pg.mongoArchitect.parts.PlannerKit');
  const { providesSort, isCovered, selectivity } = JB.require('pg.mongoArchitect.parts.PlannerEstimates');
  const { toExplain } = JB.require('pg.mongoArchitect.parts.PlannerExplain');

  const keyName = (key) => key.map(([f, d]) => f + '_' + d).join('_');
  const sameKey = (a, b) => a.length === b.length && a.every((k, i) => k[0] === b[i][0] && k[1] === b[i][1]);

  /** Plan a parsed query against the environment. Deterministic. */
  function plan(q, env) {
    const stats = env.collection(q.collection);
    const indexes = env.indexes(q.collection);
    const predBy = new Map(q.predicates.filter((p) => p.field != null).map((p) => [p.field, p]));
    const notes = [];
    let pool = indexes;
    let allowCollscan = true;
    if (q.hint) {
      if (q.hint.natural) pool = [];
      else {
        const hinted = indexes.find((ix) => (q.hint.name ? ix.name === q.hint.name : sameKey(ix.key, q.hint.key)));
        if (hinted) { pool = [hinted]; allowCollscan = false; } else notes.push('hint() names an index that does not exist (or is dropped), so it was ignored. A real server returns an error.');
      }
    }
    const cands = [];
    if (allowCollscan) cands.push({ type: 'COLLSCAN' });
    pool.forEach((ix) => {
      const a = analyzeIndex(ix, q, predBy, stats, !allowCollscan); // a hinted index is used even for a full index scan
      if (a) cands.push(a);
    });
    const built = cands.map((c) => build(c, q, env, stats));
    const rank = (b) => b.estMs + (b.cand.type === 'COLLSCAN' ? 1e-6 : 0);
    const best = built.reduce((a, b) => (rank(b) < rank(a) ? b : a), built[0]);
    return {
      query: q,
      collection: q.collection,
      stats,
      root: best.root,
      nodes: best.nodes,
      totals: best.totals,
      estMs: best.estMs,
      winner: best.cand.type === 'COLLSCAN' ? { type: 'COLLSCAN', indexName: null, key: null } : { type: 'IXSCAN', indexName: best.cand.index.name, key: best.cand.index.key },
      candidates: built.map((b) => ({ label: b.cand.type === 'COLLSCAN' ? 'COLLSCAN' : 'IXSCAN ' + b.cand.index.name, indexName: b.cand.type === 'COLLSCAN' ? null : b.cand.index.name, estMs: b.estMs, keysExamined: b.totals.keysExamined, docsExamined: b.totals.docsExamined, chosen: b === best, stages: b.nodes.filter((n) => !n.inner).map((n) => n.stage) })),
      notes: q.notes.concat(notes),
    };
  }

  return { plan, toExplain, selectivity, providesSort, isCovered, analyzeIndex, keyName, keyDoc, sameKey, DEFAULT_SEL };
});
