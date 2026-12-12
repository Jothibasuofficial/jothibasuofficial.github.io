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
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.cost', function () {
    const RATES = {
      base: 0.15,          // ms: parse, plan cache lookup, cursor setup
      key: 0.00025,        // per index key examined (B-tree walk, mostly sequential)
      fetch: 0.0012,       // per document fetched through a record id (random access)
      scanDoc: 0.0009,     // per document read by a collection scan (sequential)
      sortCmp: 0.00004,    // per comparison in an in-memory sort (n log2 n)
      row: 0.0003,         // per document returned to the client (serialisation)
      probe: 0.006,        // per indexed $lookup probe (a small query of its own)
      group: 0.0004,       // per document folded into a $group accumulator
      pass: 0.00005,       // per document through a cheap streaming stage
    };
    const SORT_LIMIT_BYTES = 100 * 1024 * 1024; // blocking sort / $group memory cap (MongoDB 4.4+)
    const LARGE_COLLECTION = 10000;

    function nodeMs(n) {
      switch (n.stage) {
        case 'IXSCAN': return n.inner ? 0 : n.keysExamined * RATES.key;
        case 'COLLSCAN': return n.inner ? 0 : n.docsExamined * RATES.scanDoc;
        case 'FETCH': return n.docsExamined * RATES.fetch;
        case 'SORT': { const k = n.input; return k > 1 ? k * Math.log2(k) * RATES.sortCmp : 0; }
        case 'LOOKUP': return n.foreignIndexed ? n.input * RATES.probe : n.lookupDocs * RATES.scanDoc;
        case 'GROUP': return n.input * RATES.group;
        default: return n.input * RATES.pass;
      }
    }

    /** Estimated execution time (ms) of a flat node list (top-down), excluding nothing. */
    function estimateMs(nodes) {
      if (!nodes.length) return 0;
      return RATES.base + nodes.reduce((s, n) => s + nodeMs(n), 0) + nodes[0].nReturned * RATES.row;
    }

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

    /** 1234 -> "1,234", 48200 -> "48.2k", 1200000 -> "1.2M". */
    function compact(n) {
      const v = Math.abs(n);
      const fmt = (x, s) => (Math.round(x * 10) / 10).toFixed(x < 10 && x % 1 ? 1 : x >= 100 ? 0 : 1).replace(/\.0$/, '') + s;
      if (v >= 1e9) return (n < 0 ? '-' : '') + fmt(v / 1e9, 'B');
      if (v >= 1e6) return (n < 0 ? '-' : '') + fmt(v / 1e6, 'M');
      if (v >= 1e4) return (n < 0 ? '-' : '') + fmt(v / 1e3, 'k');
      return Math.round(n).toLocaleString('en-US');
    }

    /** Milliseconds for display: "<0.1 ms", "0.4 ms", "37 ms", "1.12 s". */
    function ms(v) {
      if (v < 0.1) return '<0.1 ms';
      if (v < 10) return (Math.round(v * 10) / 10) + ' ms';
      if (v < 1000) return Math.round(v) + ' ms';
      return (Math.round(v / 10) / 100) + ' s';
    }

    return { RATES, SORT_LIMIT_BYTES, LARGE_COLLECTION, nodeMs, estimateMs, goldenRatio, tierOf, metrics, compact, ms, SPEED };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
