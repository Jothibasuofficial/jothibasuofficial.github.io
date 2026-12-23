/** How many documents a condition keeps. */
JB.module('pg.mongoArchitect.parts.PlannerEstimates', (JB) => {
  const { DEFAULT_SEL } = JB.require('pg.mongoArchitect.parts.PlannerKit');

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

  return { selectivity, product, providesSort, isCovered };
});
