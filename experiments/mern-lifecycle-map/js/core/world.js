/**
 * World: a pure reducer from (scenario, time) to everything the UI shows.
 * Replaying the steps up to t on every call keeps playback, stepping back and
 * scrubbing exactly consistent (there is no hidden history to get out of sync).
 *
 *   const w = worldAt(scenario, timeline.build(scenario.steps), 4200);
 *   w.index, w.progress, w.fields, w.packet, w.db, w.http, w.logs, w.payload …
 */
JB.module('pg.mernLifecycleMap.world', (JB) => {
  const TL = JB.require('pg.mernLifecycleMap.timeline');
  const copy = JB.require('pg.mernLifecycleMap.copy');
  const { apply, mask } = JB.require('pg.mernLifecycleMap.parts.WorldApply');
  const { nodeOf } = JB.require('pg.mernLifecycleMap.parts.WorldKit');

  function initial(sc) {
    const fields = {};
    (sc.screen.fields || []).forEach((f) => { fields[f.id] = ''; });
    return {
      scenario: sc.id, t: 0, index: -1, progress: 0, step: null, complete: false,
      fields, caret: null, pressed: false, ui: 'idle', message: '', detail: '',
      active: null, sending: null, visited: [], packet: null,
      serverStage: null, serverDone: [],
      db: { docs: sc.db.docs, added: 0, target: sc.db.target == null ? null : sc.db.target, seek: false, writing: false, conflict: false },
      http: { method: sc.method, url: sc.url, status: null, statusText: '' },
      outcome: null, payload: null, logs: [],
    };
  }

  /** Everything the UI needs at time t. `tl` is optional (built from the steps when omitted). */
  function worldAt(sc, tl, t) {
    tl = tl || TL.build(sc.steps);
    const end = TL.total(tl);
    t = Math.min(end, Math.max(0, Number(t) || 0));
    const w = initial(sc);
    w.t = t;
    if (t <= TL.EPS) return w;
    w.logs.push({ t: 0, text: copy.start(sc), level: 'ok', step: -1 });
    for (let i = 0; i < sc.steps.length; i++) {
      if (t <= tl[i].start + TL.EPS && i > 0) break;
      const s = sc.steps[i];
      const p = TL.progressAt(tl, i, t);
      apply(sc, w, s, p);
      w.index = i; w.progress = p; w.step = s;
      if (s.log) w.logs.push({ t: tl[i].start, text: s.log.text, level: s.log.level || 'info', step: i });
    }
    if (t >= end - TL.EPS) {
      w.complete = true;
      w.logs.push({ t: end, text: copy.finish, level: w.outcome === 'error' ? 'warn' : 'ok', step: sc.steps.length });
    }
    return w;
  }

  return { worldAt, initial, apply, nodeOf, mask };
});
