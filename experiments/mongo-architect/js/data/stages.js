/**
 * Plan-stage vocabulary: how each explain() stage is drawn (tone, icon) and
 * explained (plain-English code review). Tones map to CSS custom properties in
 * css/mongo-architect.css (`--ma-<tone>`), which are derived from shared tokens,
 * so the tree, legend and detail panel recolour with the theme automatically.
 */
JB.module('pg.mongoArchitect.stages', (JB) => {
  const { STAGES } = JB.require('pg.mongoArchitect.parts.StagesCatalog');

  const FALLBACK = {
    tone: 'other', icon: 'fa-circle', glyph: '', legend: 'Other', risk: 'neutral',
    meaning: 'An internal processing stage of the execution pipeline.',
    verdict: 'Usually fine; check how many documents flow through it.',
    action: 'Review the stages below it: the expensive work normally happens at the leaves.',
  };

  /** Legend order shown above the map (stage families, original five first). */
  const LEGEND = ['COLLSCAN', 'IXSCAN', 'FETCH', 'SORT', 'PROJECTION', 'LIMIT', 'LOOKUP'];

  function info(stage) {
    const s = STAGES[stage];
    return s ? Object.assign({ stage }, s) : Object.assign({ stage, title: stage + ' Step Layer' }, FALLBACK);
  }

  /** Stage family used by the legend highlight (PROJECTION_COVERED belongs to PROJECTION). */
  const family = (stage) => (stage === 'PROJECTION_COVERED' ? 'PROJECTION' : stage);

  return { STAGES, LEGEND, FALLBACK, info, family };
});
