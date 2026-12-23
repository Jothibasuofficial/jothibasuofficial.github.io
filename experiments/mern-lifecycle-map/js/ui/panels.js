/**
 * Text panels around the map. Each is a small Component that repaints from the
 * world snapshot and only touches the DOM when its own slice actually changed.
 *   CodePanel     source with the current step's lines highlighted
 *   LogPanel      console lines (derived from the world, so scrubbing back removes them)
 *   InsightPanel  teaching copy for the current step
 *   PayloadPanel  the JSON on the wire / in state right now
 *   Hud           status badge, request line + status code, step counter
 */
JB.module('pg.mernLifecycleMap.panels', (JB) => {
  const { scrollWithin, CodePanel } = JB.require('pg.mernLifecycleMap.parts.PanelsCode');
  const { LogPanel, InsightPanel, PayloadPanel } = JB.require('pg.mernLifecycleMap.parts.PanelsLogs');
  const { Hud, ScenarioPicker } = JB.require('pg.mernLifecycleMap.parts.PanelsHud');

  return { CodePanel, LogPanel, InsightPanel, PayloadPanel, Hud, ScenarioPicker, scrollWithin };
});
