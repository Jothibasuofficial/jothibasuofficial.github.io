/**
 * Visits: remembers which playgrounds a visitor opened (and when), so the
 * catalogue can mark them and offer "continue where you left off".
 * Stored locally only; nothing leaves the browser.
 */
(function (JB) {
  'use strict';
  var api = JB.module('visits', function (JB) {
    const Store = JB.require('core.Store');

    class Visits {
      constructor(store) { this.store = store || new Store('jb.playgrounds'); }
      all() { const v = this.store.get('visits', {}); return v && typeof v === 'object' ? v : {}; }
      record(id, at) { return this.store.update('visits', (v) => Object.assign({}, v, { [id]: at || Date.now() }), {}); }
      has(id) { return Object.prototype.hasOwnProperty.call(this.all(), id); }
      /** Most recent first. */
      recent(limit) { return Object.entries(this.all()).sort((a, b) => b[1] - a[1]).slice(0, limit || 5).map(([id, at]) => ({ id, at })); }
      clear() { this.store.remove('visits'); }
    }

    const visits = new Visits();
    visits.Visits = Visits;
    return visits;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
