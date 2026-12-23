/** Aggregation stages. */
JB.module('pg.mongoArchitect.parts.QueryParserPipeline', (JB) => {
  const { isPlainObject, predicatesOf, sortOf, countArg, projectionOf } = JB.require('pg.mongoArchitect.parts.QueryParserPredicates');

  function postStage(name, spec, r, tok, notes) {
    switch (name) {
      case '$lookup':
        if (!isPlainObject(spec) || !spec.from) r.fail('$lookup needs at least { from, localField, foreignField, as }', tok);
        if (spec.pipeline && !spec.foreignField) notes.push('$lookup with a sub-pipeline is simulated as an unindexed join.');
        return { type: 'LOOKUP', from: String(spec.from), localField: spec.localField != null ? String(spec.localField) : null, foreignField: spec.foreignField != null ? String(spec.foreignField) : null, as: spec.as != null ? String(spec.as) : 'joined' };
      case '$limit': return { type: 'LIMIT', n: countArg(spec, '$limit', r, tok) };
      case '$skip': return { type: 'SKIP', n: countArg(spec, '$skip', r, tok) };
      case '$sort': return { type: 'SORT', sort: sortOf(spec, r, tok) };
      case '$match': return { type: 'MATCH', predicates: predicatesOf(spec, notes) };
      case '$group': return { type: 'GROUP', by: isPlainObject(spec) ? spec._id : null };
      case '$count': return { type: 'GROUP', by: null, count: true };
      case '$unwind': return { type: 'UNWIND', path: typeof spec === 'string' ? spec : isPlainObject(spec) ? spec.path : null };
      case '$project': case '$addFields': case '$set': case '$unset': return { type: 'PROJECTION', fields: isPlainObject(spec) ? Object.keys(spec) : [] };
      default:
        notes.push(name + ' is shown as a generic pipeline stage.');
        return { type: name.replace(/^\$/, '').toUpperCase() };
    }
  }

  /** Fold an aggregation pipeline into the find-layer query + remaining stages. */
  function applyPipeline(q, stages, r, tok) {
    if (!Array.isArray(stages)) r.fail('aggregate() expects an array of stages: aggregate([ { $match: … } ])', tok);
    let prefix = true;
    stages.forEach((st) => {
      if (!isPlainObject(st) || Object.keys(st).length !== 1) r.fail('Each pipeline stage must be an object with exactly one $stage key', tok);
      const name = Object.keys(st)[0];
      const spec = st[name];
      if (!name.startsWith('$')) r.fail('Unknown pipeline stage "' + name + '" (stages start with $)', tok);
      if (prefix) {
        const clean = q.limit == null && !q.skip && !q.projection;
        if (name === '$match' && clean) { predicatesOf(spec, q.notes).forEach((p) => q.predicates.push(p)); return; }
        if (name === '$sort' && clean && !q.sort.length) { q.sort = sortOf(spec, r, tok); return; }
        if (name === '$skip' && q.limit == null) { q.skip += countArg(spec, '$skip', r, tok); return; }
        if (name === '$limit') { const n = countArg(spec, '$limit', r, tok); q.limit = q.limit == null ? n : Math.min(q.limit, n); return; }
        if (name === '$project' && !q.projection) { q.projection = projectionOf(spec); return; }
        prefix = false;
      }
      q.pipeline.push(postStage(name, spec, r, tok, q.notes));
    });
  }

  return { applyPipeline };
});
