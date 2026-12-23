/** Cost of each stage. */
JB.module('pg.mongoArchitect.parts.CostRates', () => {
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

  return { RATES, SORT_LIMIT_BYTES, LARGE_COLLECTION, nodeMs, estimateMs };
});
