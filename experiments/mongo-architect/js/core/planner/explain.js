/** The explain() document. */
JB.module('pg.mongoArchitect.parts.PlannerExplain', () => {
  /* ------------------------------------------------------------ explain() JSON */

  const STAGE_KEYS = ['indexName', 'keyPattern', 'direction', 'sortPattern', 'limitAmount', 'skipAmount', 'from', 'localField', 'foreignField', 'as'];

  function stageJSON(n, withStats) {
    const o = { stage: n.stage === 'LOOKUP' ? 'EQ_LOOKUP' : n.stage === 'MATCH' ? '$match' : n.stage };
    STAGE_KEYS.forEach((k) => { if (n[k] != null) o[k] = n[k]; });
    if (n.stage === 'SORT') o.type = n.limitAmount != null ? 'simple (top-k)' : 'simple';
    if (n.filter && n.filter.length) o.filter = n.filter.reduce((f, k) => ((f[k] = '…'), f), {});
    if (withStats) {
      o.nReturned = n.nReturned;
      if (n.stage === 'IXSCAN') o.keysExamined = n.keysExamined;
      if (n.stage === 'FETCH' || n.stage === 'COLLSCAN') o.docsExamined = n.docsExamined;
      if (n.stage === 'LOOKUP') { o.totalKeysExamined = n.lookupKeys; o.totalDocsExamined = n.lookupDocs; o.collectionScans = n.foreignIndexed ? 0 : n.input; o.indexesUsed = n.foreignIndexed ? [n.foreignIndex] : []; }
      if (n.stage === 'SORT') o.memUsage = n.sortBytes;
    }
    const kids = n.children.filter((c) => !c.inner);
    if (kids.length) o.inputStage = stageJSON(kids[0], withStats);
    return o;
  }

  /** A MongoDB-shaped explain("executionStats") document for the plan (flagged as simulated). */
  function toExplain(p) {
    return {
      simulated: true,
      queryPlanner: {
        namespace: 'db.' + p.collection,
        parsedQuery: p.query.predicates.map((x) => ({ [x.field || x.operator]: x.display })),
        winningPlan: stageJSON(p.root, false),
        rejectedPlans: p.candidates.filter((c) => !c.chosen).map((c) => ({ plan: c.stages.join(' <- '), estimatedMs: Math.round(c.estMs * 100) / 100 })),
      },
      executionStats: {
        nReturned: p.totals.nReturned,
        executionTimeMillisEstimate: Math.round(p.estMs),
        totalKeysExamined: p.totals.keysExamined,
        totalDocsExamined: p.totals.docsExamined,
        executionStages: stageJSON(p.root, true),
      },
    };
  }

  return { toExplain };
});
