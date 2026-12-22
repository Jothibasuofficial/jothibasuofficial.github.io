/**
 * course.Sim: base class for the logic behind a lesson picture. `act(id)` runs
 * one rule and returns beats, small steps the Stage plays one after another:
 *   { say, move: [from, to], moves: [[from, to], …], carry, icon, n, land, at, result, snap }
 * Nodes are numbered from left to right. `snap` is the whole picture after the
 * beat, so the view never has to work anything out. Pure and deterministic.
 *
 * A course extends it and supplies `static get config()`:
 *   { words: { story, real }, seed: { lessonId(sim) }, rules: { lessonId(sim, actionId) } }
 */
(function (JB) {
  'use strict';
  var api = JB.module('course.Sim', function () {
    class Sim {
      constructor(lesson, view, mode) {
        this.lesson = lesson;
        this.view = view || 'real';
        this.words = Object.assign({}, this.constructor.config.words[this.view], (lesson.words || {})[this.view]);
        this.mode = mode || (lesson.modes ? lesson.modes[0][0] : null);
        this.reset();
      }

      reset() {
        this.now = 0; this.seq = 0; this.step = 0; this.done = false;
        this.stores = {}; this.tags = {}; this.off = []; this.meter = '';
        this.start();
        const seed = this.constructor.config.seed[this.lesson.id];
        if (seed) seed(this);
      }

      /** Extra starting state for a course. */
      start() {}

      setMode(mode) {
        if (!(this.lesson.modes || []).some((m) => m[0] === mode)) throw new RangeError('Unknown mode "' + mode + '"');
        this.mode = mode;
        if (!this.lesson.keep) this.reset();
      }

      act(id) {
        if (!this.lesson.actions.some((a) => a[0] === id)) throw new RangeError('Unknown action "' + id + '"');
        this.beats = [];
        this.constructor.config.rules[this.lesson.id](this, id);
        return { beats: this.beats, done: this.done };
      }

      /* ---------- helpers used by the rules ---------- */
      get icon() { return (this.lesson.icon || {})[this.view] || 'fa-circle'; }
      text(s) { return s.replace(/\{(\w+)\}/g, (m, w) => (this.words[w] != null ? this.words[w] : m)); }
      beat(say, o) { this.beats.push(Object.assign({ say: this.text(say || ''), snap: this.snap() }, { icon: this.icon }, o)); }

      put(node, key, o) {
        const s = (this.stores[node] = this.stores[node] || new Map());
        s.set(key, Object.assign({ key, icon: this.icon, text: '', until: Infinity, ttl: 0 }, o));
      }
      get(node, key) { return (this.stores[node] && this.stores[node].get(key)) || null; }
      drop(node, key) { if (this.stores[node]) { if (key == null) this.stores[node].clear(); else this.stores[node].delete(key); } }
      old(e) { return this.now >= e.until; }

      snap() {
        const stores = {};
        Object.keys(this.stores).forEach((n) => {
          stores[n] = [...this.stores[n].values()].map((e) => ({ key: e.key, icon: e.icon, text: e.text, note: e.note || '', old: this.old(e), left: e.ttl ? Math.max(0, Math.min(1, (e.until - this.now) / e.ttl)) : null }));
        });
        return { stores, tags: Object.assign({}, this.tags), off: this.off.slice(), meter: this.text(this.meter) };
      }
    }
    return Sim;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
