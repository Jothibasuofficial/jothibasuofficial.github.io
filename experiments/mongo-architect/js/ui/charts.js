/**
 * Small D3/SVG charts for the golden-rule panel (they replace Chart.js):
 *   EfficiencyDonut  useful reads vs wasted work, centre % tween
 *   VolumeBars       examined vs returned on a log scale, direct labels
 * Fills are CSS classes bound to token-derived custom properties, so a theme
 * switch recolours them; retheme() re-renders to refresh computed geometry/text.
 */
JB.module('pg.mongoArchitect.charts', (JB) => {
  const { EfficiencyDonut } = JB.require('pg.mongoArchitect.parts.ChartsDonut');
  const { VolumeBars } = JB.require('pg.mongoArchitect.parts.ChartsBars');

  return { EfficiencyDonut, VolumeBars };
});
