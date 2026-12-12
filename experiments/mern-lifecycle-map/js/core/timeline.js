/**
 * Timeline maths for a list of steps with durations. Pure and deterministic.
 *
 * Convention: time t = 0 is "standby" (nothing has happened). Step i occupies
 * (start_i, end_i]; at exactly t = end_i step i is still the current step (fully
 * done), which is where stepping and "pause at each step" land.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mernLifecycleMap.timeline', function () {
    const EPS = 1e-6;

    /** [{ start, end, duration }] with cumulative times. */
    function build(steps) {
      let t = 0;
      return steps.map((s) => {
        const d = Math.max(1, Number(s.duration) || 0);
        const seg = { start: t, end: t + d, duration: d };
        t += d;
        return seg;
      });
    }

    const total = (tl) => (tl.length ? tl[tl.length - 1].end : 0);

    /** Index of the current step at time t, or -1 at standby. */
    function indexAt(tl, t) {
      if (!(t > EPS) || !tl.length) return -1;
      for (let i = 0; i < tl.length; i++) if (t <= tl[i].end + EPS) return i;
      return tl.length - 1;
    }

    /** 0..1 progress through step i at time t. */
    function progressAt(tl, i, t) {
      if (i < 0) return 0;
      const s = tl[i];
      return Math.min(1, Math.max(0, (t - s.start) / s.duration));
    }

    /** Next step boundary strictly after t (end of the current step, or of the next one when t sits on a boundary). */
    function nextBoundary(tl, t) {
      for (let i = 0; i < tl.length; i++) if (tl[i].end > t + EPS) return tl[i].end;
      return total(tl);
    }

    /** Previous step boundary strictly before t (0 = standby). */
    function prevBoundary(tl, t) {
      let b = 0;
      for (let i = 0; i < tl.length; i++) { if (tl[i].end < t - EPS) b = tl[i].end; else break; }
      return b;
    }

    return { build, total, indexAt, progressAt, nextBoundary, prevBoundary, EPS };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
