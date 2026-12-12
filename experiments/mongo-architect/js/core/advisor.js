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
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.advisor', function (JB) {
    const planner = JB.require('pg.mongoArchitect.planner');
    const cost = JB.require('pg.mongoArchitect.cost');
    const { compact } = cost;
    const { formatBytes } = JB.require('math');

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

    return { advise, review, esrParts, command };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
