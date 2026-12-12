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
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.planner', function (JB) {
    const cost = JB.require('pg.mongoArchitect.cost');

    /** Fallback selectivity when the sample statistics do not know a field. */
    const DEFAULT_SEL = { eq: 0.002, range: 0.25, regex: 0.1, anchoredRegex: 0.05, exists: 0.6, ne: 0.95, other: 0.5 };
    const UNWIND_FANOUT = 3;
    const POST_MATCH_SEL = 0.5;

    function selectivity(p, stats) {
      const known = p.field != null && stats.sel && typeof stats.sel[p.field] === 'number' ? stats.sel[p.field] : null;
      switch (p.op) {
        case 'eq': return known != null ? known : DEFAULT_SEL.eq;
        case 'in': return Math.min(1, (known != null ? known : DEFAULT_SEL.eq) * (p.values || 1));
        case 'range': return known != null ? known : DEFAULT_SEL.range;
        case 'regex': return known != null ? known : p.anchored ? DEFAULT_SEL.anchoredRegex : DEFAULT_SEL.regex;
        case 'ne': return known != null ? 1 - known : DEFAULT_SEL.ne;
        case 'exists': return DEFAULT_SEL.exists;
        default: return DEFAULT_SEL.other;
      }
    }
    const product = (preds, stats) => preds.reduce((s, p) => s * selectivity(p, stats), 1);

    const keyName = (key) => key.map(([f, d]) => f + '_' + d).join('_');
    const keyDoc = (key) => '{ ' + key.map(([f, d]) => f + ': ' + d).join(', ') + ' }';
    const sortDoc = (sort) => '{ ' + sort.map((s) => s.field + ': ' + s.dir).join(', ') + ' }';
    const sameKey = (a, b) => a.length === b.length && a.every((k, i) => k[0] === b[i][0] && k[1] === b[i][1]);

    /** Can this index return documents already in `sort` order? Equality-bound prefix fields are skipped. */
    function providesSort(key, sort, predBy) {
      if (!sort.length) return { ok: false };
      let i = 0, sign = 0;
      for (const s of sort) {
        while (i < key.length && key[i][0] !== s.field && predBy.get(key[i][0]) && predBy.get(key[i][0]).op === 'eq') i++;
        if (i >= key.length || key[i][0] !== s.field) return { ok: false };
        const sg = key[i][1] === s.dir ? 1 : -1;
        if (sign && sg !== sign) return { ok: false };
        sign = sg;
        i++;
      }
      return { ok: true, direction: sign > 0 ? 'forward' : 'backward' };
    }

    /** Fields the find layer needs, for the covered-query check. */
    function isCovered(key, q) {
      const proj = q.projection;
      if (!proj || proj.mode !== 'include') return false;
      const fields = new Set(key.map((k) => k[0]));
      if (!proj.excludeId && !fields.has('_id')) return false;
      if (q.predicates.some((p) => p.field == null)) return false;
      const need = proj.include.concat(q.predicates.map((p) => p.field), q.sort.map((s) => s.field));
      return need.every((f) => fields.has(f));
    }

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

    /* ------------------------------------------------------------ chain building */

    function findLayer(cand, q, stats) {
      const docs = stats.docs;
      const allSel = product(q.predicates, stats);
      const chain = [];
      const filterFields = q.predicates.map((p) => p.field || p.operator);
      let sortProvided = false;
      if (cand.type === 'COLLSCAN') {
        chain.push({ stage: 'COLLSCAN', kind: 'scan', fullIn: docs, fullOut: Math.round(docs * allSel), attrs: { direction: 'forward', filter: filterFields } });
      } else {
        const keys = Math.round(docs * cand.keysSel);
        const afterKeys = Math.round(docs * cand.keyFilteredSel);
        sortProvided = cand.sortInfo.ok;
        chain.push({ stage: 'IXSCAN', kind: 'scan', fullIn: keys, fullOut: afterKeys, attrs: {
          indexName: cand.index.name, keyPattern: keyDoc(cand.index.key), direction: sortProvided ? cand.sortInfo.direction : 'forward',
          bounds: cand.bounded, keyFilter: cand.keyFilter, providesSort: sortProvided,
        } });
        if (!cand.covered) chain.push({ stage: 'FETCH', kind: 'stream', fullIn: afterKeys, fullOut: Math.round(docs * allSel), attrs: { filter: cand.residual } });
      }
      const top = () => chain[chain.length - 1].fullOut;
      const limitAmount = q.limit != null ? q.limit + q.skip : null;
      if (q.sort.length && !sortProvided) {
        chain.push({ stage: 'SORT', kind: 'blocking', fullIn: top(), fullOut: limitAmount != null ? Math.min(top(), limitAmount) : top(), limitAmount, attrs: { sortPattern: sortDoc(q.sort), type: limitAmount != null ? 'top-k' : 'full' } });
      }
      if (q.skip) chain.push({ stage: 'SKIP', kind: 'skip', n: q.skip, fullIn: top(), fullOut: Math.max(0, top() - q.skip), attrs: { skipAmount: q.skip } });
      if (q.limit != null && !(q.sort.length && !sortProvided)) chain.push({ stage: 'LIMIT', kind: 'limit', n: q.limit, fullIn: top(), fullOut: Math.min(top(), q.limit), attrs: { limitAmount: q.limit } });
      if (q.projection) {
        const covered = cand.type === 'IXSCAN' && cand.covered;
        chain.push({ stage: covered ? 'PROJECTION_COVERED' : 'PROJECTION', kind: 'stream', fullIn: top(), fullOut: top(), attrs: { fields: q.projection.mode === 'include' ? q.projection.include : q.projection.exclude.map((f) => '-' + f), excludeId: q.projection.excludeId } });
      }
      return chain;
    }

    function pipelineLayer(chain, q, env) {
      q.pipeline.forEach((st) => {
        const inn = chain[chain.length - 1].fullOut;
        switch (st.type) {
          case 'LIMIT': chain.push({ stage: 'LIMIT', kind: 'limit', n: st.n, fullIn: inn, fullOut: Math.min(inn, st.n), attrs: { limitAmount: st.n, pipeline: true } }); break;
          case 'SKIP': chain.push({ stage: 'SKIP', kind: 'skip', n: st.n, fullIn: inn, fullOut: Math.max(0, inn - st.n), attrs: { skipAmount: st.n, pipeline: true } }); break;
          case 'SORT': chain.push({ stage: 'SORT', kind: 'blocking', fullIn: inn, fullOut: inn, limitAmount: null, attrs: { sortPattern: sortDoc(st.sort), type: 'full', pipeline: true } }); break;
          case 'GROUP': chain.push({ stage: 'GROUP', kind: 'group', count: !!st.count, fullIn: inn, fullOut: groupsFor(inn, st.count), attrs: { pipeline: true } }); break;
          case 'MATCH': chain.push({ stage: 'MATCH', kind: 'stream', fullIn: inn, fullOut: Math.round(inn * POST_MATCH_SEL), attrs: { filter: st.predicates.map((p) => p.field || p.operator), pipeline: true } }); break;
          case 'UNWIND': chain.push({ stage: 'UNWIND', kind: 'stream', fullIn: inn, fullOut: inn * UNWIND_FANOUT, attrs: { path: st.path, pipeline: true } }); break;
          case 'LOOKUP': {
            const foreign = env.collection(st.from);
            const fIdx = env.indexes(st.from);
            const ff = st.foreignField;
            const ix = ff == null ? null : ff === '_id' ? (fIdx.find((i) => i.key[0][0] === '_id') || { name: '_id_', key: [['_id', 1]] }) : fIdx.find((i) => i.key[0][0] === ff);
            chain.push({ stage: 'LOOKUP', kind: 'stream', fullIn: inn, fullOut: inn, attrs: {
              from: st.from, localField: st.localField, foreignField: ff, as: st.as, foreignIndexed: !!ix, foreignIndex: ix ? ix.name : null,
              foreignDocs: foreign.docs, pipeline: true,
            } });
            break;
          }
          default: chain.push({ stage: st.type, kind: 'stream', fullIn: inn, fullOut: inn, attrs: { pipeline: true } });
        }
      });
      return chain;
    }
    const groupsFor = (n, count) => (n <= 0 ? 0 : count ? 1 : Math.max(1, Math.min(n, Math.round(Math.sqrt(n)))));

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

    return { plan, toExplain, selectivity, providesSort, isCovered, analyzeIndex, keyName, keyDoc, sameKey, DEFAULT_SEL };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
