/** What one event changes. */
JB.module('pg.mernLifecycleMap.parts.WorldApply', (JB) => {
  const { nodeOf } = JB.require('pg.mernLifecycleMap.parts.WorldKit');

  const mask = (s) => '•'.repeat(String(s).length);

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

  return { mask, apply };
});
