/**
 * Advisor: index recommendations and the "senior dev review" findings.
 *
 *   advise(query, plan, env)  -> [{ collection, key, name, command, parts, order, rationale, before, after, satisfied }]
 *   review(plan, metrics)     -> [{ level: 'danger'|'warning'|'info'|'success', title, text }]
 *
 * Recommendations follow MongoDB's ESR guideline (Equality, Sort, Range) and
 * are then *checked* with the planner: the ESR shape and the alternative
 * Equality-Range-Sort shape are both planned, and the cheaper one is offered,
 * with a rationale explaining why. Pure: no DOM, deterministic.
 */
JB.module('pg.mongoArchitect.advisor', (JB) => {
  const planner = JB.require('pg.mongoArchitect.planner');
  const cost = JB.require('pg.mongoArchitect.cost');
  const { compact } = cost;
  const { esrParts, shapes, withIndex, command, rationale } = JB.require('pg.mongoArchitect.parts.AdvisorIndexShapes');
  const { review } = JB.require('pg.mongoArchitect.parts.AdvisorReview');

  function advise(q, plan, env) {
    const out = [];
    const parts = esrParts(q);
    const current = plan;
    const options = shapes(parts).map((s) => {
      const p = planner.plan(q, withIndex(env, q.collection, s.key));
      return Object.assign(s, { plan: p });
    });
    if (options.length) {
      const best = options.reduce((a, b) => (b.plan.estMs < a.plan.estMs * 0.9 ? b : a), options[0]);
      const existing = env.indexes(q.collection).find((ix) => planner.sameKey(ix.key, best.key)) ||
        env.indexes(q.collection).find((ix) => ix.key.length >= best.key.length && planner.sameKey(ix.key.slice(0, best.key.length), best.key));
      const satisfied = !!existing || best.plan.estMs >= current.estMs * 0.9;
      const esr = options.find((o) => o.order === 'ESR');
      out.push({
        collection: q.collection, key: best.key, name: planner.keyName(best.key), command: command(q.collection, best.key),
        parts, order: best.order,
        rationale: rationale(best.order, parts, { sortField: parts.sort.map((s) => s[0]).join(', '), esr }),
        before: { estMs: current.estMs, keys: current.totals.keysExamined, docs: current.totals.docsExamined, stages: current.nodes.filter((n) => !n.inner).map((n) => n.stage) },
        after: { estMs: best.plan.estMs, keys: best.plan.totals.keysExamined, docs: best.plan.totals.docsExamined, stages: best.plan.nodes.filter((n) => !n.inner).map((n) => n.stage) },
        satisfied, existing: existing ? existing.name : null, kind: 'query',
      });
    }
    plan.nodes.filter((n) => n.stage === 'LOOKUP' && !n.foreignIndexed && n.foreignField).forEach((n) => {
      const key = [[n.foreignField, 1]];
      out.push({
        collection: n.from, key, name: planner.keyName(key), command: command(n.from, key), parts: { equality: [n.foreignField], sort: [], range: [] }, order: 'ESR',
        rationale: '$lookup runs one equality query on ' + n.from + '.' + n.foreignField + ' per input document. Without an index each one is a full collection scan (' + compact(n.foreignDocs) + ' documents).',
        before: { estMs: plan.estMs, docs: plan.totals.docsExamined }, after: null, satisfied: false, existing: null, kind: 'lookup',
      });
    });
    return out;
  }

  return { advise, review, esrParts, command };
});
