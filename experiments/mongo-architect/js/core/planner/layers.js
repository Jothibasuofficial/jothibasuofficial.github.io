/** The stages of a plan. */
JB.module('pg.mongoArchitect.parts.PlannerLayers', (JB) => {
  const { product } = JB.require('pg.mongoArchitect.parts.PlannerEstimates');
  const { keyDoc } = JB.require('pg.mongoArchitect.parts.PlannerKit');

  const UNWIND_FANOUT = 3;
  const POST_MATCH_SEL = 0.5;
  const sortDoc = (sort) => '{ ' + sort.map((s) => s.field + ': ' + s.dir).join(', ') + ' }';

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

  return { findLayer, pipelineLayer, groupsFor };
});
