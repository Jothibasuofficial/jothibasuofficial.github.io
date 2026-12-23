/** Running the layers and adding them up. */
JB.module('pg.mongoArchitect.parts.PlannerTree', (JB) => {
  const cost = JB.require('pg.mongoArchitect.cost');
  const { groupsFor, findLayer, pipelineLayer } = JB.require('pg.mongoArchitect.parts.PlannerLayers');

  /** Top-down demand, then bottom-up actual counts. Mutates and returns the chain. */
  function execute(chain) {
    let demand = Infinity;
    for (let i = chain.length - 1; i >= 0; i--) {
      const s = chain[i];
      s.demandOut = demand;
      if (s.kind === 'limit') demand = Math.min(demand, s.n);
      else if (s.kind === 'skip') demand = demand + s.n;
      else if (s.kind === 'blocking' || s.kind === 'group') demand = Infinity;
      else demand = s.fullOut > 0 ? demand * (s.fullIn / s.fullOut) : Infinity;
      s.demandIn = demand;
    }
    chain.forEach((s, i) => {
      if (i === 0) s.input = Math.min(s.fullIn, Math.ceil(s.demandIn - 1e-9));
      else s.input = chain[i - 1].out;
      switch (s.kind) {
        case 'limit': s.out = Math.min(s.input, s.n); break;
        case 'skip': s.out = Math.max(0, s.input - s.n); break;
        case 'blocking': s.out = s.limitAmount != null ? Math.min(s.input, s.limitAmount) : s.input; break;
        case 'group': s.out = groupsFor(s.input, s.count); break;
        default: s.out = s.fullIn > 0 ? Math.min(s.fullOut, Math.round(s.input * (s.fullOut / s.fullIn))) : 0;
      }
    });
    return chain;
  }

  /** Chain (bottom-up) -> nested tree (top-down) + flat node list with stable ids. */
  function toTree(chain, collection, stats) {
    const seen = {};
    const idFor = (stage, coll) => { const k = stage + '@' + coll; seen[k] = (seen[k] || 0) + 1; return k + '#' + seen[k]; };
    const nodes = [];
    let child = null;
    chain.forEach((s) => {
      const n = Object.assign({ stage: s.stage, collection, input: s.input, nReturned: s.out, keysExamined: 0, docsExamined: 0, children: [] }, s.attrs);
      if (s.stage === 'IXSCAN') n.keysExamined = s.input;
      if (s.stage === 'COLLSCAN' || s.stage === 'FETCH') n.docsExamined = s.input;
      if (s.stage === 'SORT') { n.limitAmount = s.limitAmount; n.sortBytes = (s.limitAmount != null ? Math.min(s.input, s.limitAmount) : s.input) * stats.avgObjSize; }
      if (s.stage === 'LOOKUP') {
        n.lookupKeys = n.foreignIndexed ? s.input : 0;
        n.lookupDocs = n.foreignIndexed ? s.input : s.input * n.foreignDocs;
        const inner = n.foreignIndexed
          ? { stage: 'IXSCAN', collection: n.from, inner: true, indexName: n.foreignIndex, keyPattern: '{ ' + n.foreignField + ': 1 }', direction: 'forward', input: n.lookupKeys, keysExamined: n.lookupKeys, docsExamined: 0, nReturned: s.input, perProbe: 1, children: [] }
          : { stage: 'COLLSCAN', collection: n.from, inner: true, input: n.lookupDocs, keysExamined: 0, docsExamined: n.lookupDocs, nReturned: s.input, perProbe: n.foreignDocs, children: [] };
        n.children.push(inner);
      }
      if (child) n.children.unshift(child);
      child = n;
    });
    const root = child;
    const walk = (n, depth) => { n.id = idFor(n.stage, n.collection); n.depth = depth; nodes.push(n); n.children.forEach((c) => walk(c, depth + 1)); };
    if (root) walk(root, 0);
    return { root, nodes };
  }

  function totalsOf(nodes) {
    let keys = 0, docs = 0;
    nodes.forEach((n) => {
      if (n.inner) return;
      keys += n.keysExamined + (n.lookupKeys || 0);
      docs += n.docsExamined + (n.lookupDocs || 0);
    });
    return { nReturned: nodes.length ? nodes[0].nReturned : 0, keysExamined: keys, docsExamined: docs, stages: nodes.filter((n) => !n.inner).length };
  }

  function build(cand, q, env, stats) {
    const chain = execute(pipelineLayer(findLayer(cand, q, stats), q, env));
    const { root, nodes } = toTree(chain, q.collection, stats);
    const totals = totalsOf(nodes);
    return { cand, chain, root, nodes, totals, estMs: cost.estimateMs(nodes) };
  }

  return { build };
});
