/**
 * Earth Axis Explorer: small reusable UI primitives.
 *   Seg        a .jb-seg segmented control with an animated thumb (emits 'change')
 *   Readouts   live numbers that tween to new values and "pop" on discrete changes
 *   Sparkline  an SVG line of a series with a marker that follows the current year
 */
JB.module('pg.earthAxis.controls', (JB) => {
  const { Seg } = JB.require('pg.earthAxis.parts.ControlsSeg');
  const { Readouts } = JB.require('pg.earthAxis.parts.ControlsReadouts');
  const { Sparkline } = JB.require('pg.earthAxis.parts.ControlsSparkline');

  return { Seg, Readouts, Sparkline };
});
