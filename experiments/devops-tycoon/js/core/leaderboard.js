/**
 * Leaderboard: the local "SRE archives" (top runs by uptime). Pure: persistence
 * is injected (anything with get/set/remove, e.g. JB.core.Store), dates are passed in.
 *
 *   const board = new Leaderboard(new JB.core.Store('jb.devops-tycoon'), { legacy: new JB.core.Store('') });
 *   board.add({ uptime: 87, scenario: 'surge', won: false, date: '12/12/2026' });  // -> rank (0-based) or -1
 *
 * `legacy` migrates the original page's raw `devops-tycoon-scores` key once.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.Leaderboard', function () {
    const LEGACY_KEY = 'devops-tycoon-scores';
    const valid = (e) => e && typeof e === 'object' && Number.isFinite(e.uptime) && e.uptime >= 0;
    const norm = (e) => ({ uptime: Math.floor(e.uptime), scenario: e.scenario || 'surge', won: !!e.won, date: String(e.date || '') });

    class Leaderboard {
      constructor(store, opts) {
        const o = opts || {};
        this.store = store;
        this.limit = o.limit || 5;
        this.key = o.key || 'scores';
        if (o.legacy) this.migrate(o.legacy, o.legacyKey || LEGACY_KEY);
      }

      all() {
        const v = this.store.get(this.key, []);
        return Array.isArray(v) ? v.filter(valid).map(norm) : [];
      }

      best() { const a = this.all(); return a.length ? a[0] : null; }

      static compare(a, b) { return b.uptime - a.uptime || Number(b.won) - Number(a.won); }

      _save(list) {
        const top = list.filter(valid).map(norm).sort(Leaderboard.compare).slice(0, this.limit);
        this.store.set(this.key, top);
        return top;
      }

      /** Insert a run; returns its 0-based rank in the kept list, or -1 if it did not place. Ties keep the older run first. */
      add(entry) {
        if (!valid(entry)) throw new TypeError('Leaderboard.add: uptime must be a non-negative number');
        const e = norm(entry);
        const list = this.all().concat([e]).sort(Leaderboard.compare);
        const rank = list.indexOf(e);
        this.store.set(this.key, list.slice(0, this.limit));
        return rank < this.limit ? rank : -1;
      }

      migrate(legacy, key) {
        const old = legacy.get(key, null);
        if (!Array.isArray(old) || !old.length) return 0;
        const goal = 120;
        this._save(this.all().concat(old.filter(valid).map((s) => ({ uptime: s.uptime, date: s.date, scenario: 'surge', won: s.uptime >= goal }))));
        legacy.remove(key);
        return old.length;
      }

      clear() { this.store.remove(this.key); }
    }
    Leaderboard.LEGACY_KEY = LEGACY_KEY;
    return Leaderboard;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
