/**
 * Static copy for panels that is not tied to a single step.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.copy', function () {
    return {
      /** Shown in the console before a run (dimmed). */
      bootLogs: ['> libuv thread pool initialised', '> MERN sandbox listening on :3000', '> MongoDB connection pool ready'],
      standby: {
        label: 'Core logic',
        title: 'Architectural awareness',
        body: 'System on standby. Run the simulation (Space) to follow one request from a React state change, through Express and MongoDB, and back to the UI. Step with ← / →, or drag the timeline.',
      },
      complete: {
        success: (sc, status) => ({ title: 'Round trip complete · ' + status, body: 'One request, ' + sc.steps.length + ' steps, four tiers. Press Space to replay, pick another scenario, or click any step on the right to revisit it.' }),
        error: (sc, status) => ({ title: 'Handled failure · ' + status, body: 'The database refused the write and every tier reported it cleanly: the user sees a helpful message instead of a crash. Press Space to replay or try another scenario.' }),
      },
      start: (sc) => 'Initializing ' + sc.name.toLowerCase() + ' pipeline...',
      finish: 'Full-Stack Lifecycle Simulation Finished.',
      speeds: [0.5, 1, 2, 4],
    };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
