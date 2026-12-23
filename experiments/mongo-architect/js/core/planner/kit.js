/** Shared by the parts of planner.js. */
JB.module('pg.mongoArchitect.parts.PlannerKit', () => {
  /** Fallback selectivity when the sample statistics do not know a field. */
  const DEFAULT_SEL = { eq: 0.002, range: 0.25, regex: 0.1, anchoredRegex: 0.05, exists: 0.6, ne: 0.95, other: 0.5 };
  const keyDoc = (key) => '{ ' + key.map(([f, d]) => f + ': ' + d).join(', ') + ' }';

  return { DEFAULT_SEL, keyDoc };
});
