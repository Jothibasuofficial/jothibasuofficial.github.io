/**
 * World: a pure reducer from (scenario, time) to everything the UI shows.
 * Replaying the steps up to t on every call keeps playback, stepping back and
 * scrubbing exactly consistent (there is no hidden history to get out of sync).
 *
 *   const w = worldAt(scenario, timeline.build(scenario.steps), 4200);
 *   w.index, w.progress, w.fields, w.packet, w.db, w.http, w.logs, w.payload …
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.world', function (JB) {
    const TL = JB.require('pg.mernLifecycleMap.timeline');
    const copy = JB.require('pg.mernLifecycleMap.copy');

    /** The tier that "handles" a step (transit steps are handled by their destination). */
    const nodeOf = (step) => step.node || step.to || null;
    const mask = (s) => '•'.repeat(String(s).length);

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

    function formState(sc, w) {
      const json = {};
      (sc.screen.fields || []).forEach((f) => { json[f.id] = f.mask ? mask(w.fields[f.id]) : w.fields[f.id]; });
      return json;
    }

    /** Apply step `s` at progress p (0..1) to world w. Transient flags are reset first, so only the current step's survive. */
    function apply(sc, w, s, p) {
      w.caret = null; w.pressed = false; w.packet = null; w.sending = null; w.serverStage = null;
      w.db.seek = false; w.db.writing = false;
      w.active = nodeOf(s);
      if (!w.visited.includes(w.active)) w.visited.push(w.active);
      switch (s.kind) {
        case 'type': {
          const n = Math.round(s.text.length * p);
          w.fields[s.field] = s.text.slice(0, n);
          if (p < 1) w.caret = s.field;
          break;
        }
        case 'click':
          w.pressed = p < 0.4;
          if (p >= 0.3) w.ui = 'loading';
          break;
        case 'transit':
          w.sending = s.from;
          w.packet = { from: s.from, to: s.to, dir: s.dir, label: s.label, p };
          if (!w.visited.includes(s.from)) w.visited.push(s.from);
          break;
        case 'handle':
          w.serverStage = s.stage;
          if (p >= 1 && !w.serverDone.includes(s.stage)) w.serverDone.push(s.stage);
          if (s.status) { w.http.status = s.status; w.http.statusText = s.statusText || ''; }
          break;
        case 'query':
          w.db.seek = true;
          break;
        case 'persist':
          w.db.writing = true;
          if (p >= 0.35) w.db.added = 1;
          break;
        case 'reject':
          w.db.writing = true;
          if (p >= 0.35) w.db.conflict = true;
          break;
        case 'render':
          w.ui = s.outcome; w.message = s.message; w.detail = s.detail || '';
          w.outcome = s.outcome;
          break;
        default:
          throw new Error('Unknown step kind "' + s.kind + '"');
      }
      w.payload = s.payload ? (s.payload.live === 'form' ? { label: s.payload.label, json: formState(sc, w) } : s.payload) : null;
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
