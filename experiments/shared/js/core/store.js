/**
 * Store: namespaced, JSON-safe persistence over localStorage with an in-memory
 * fallback (private mode, sandboxed iframes, Node tests).
 *
 *   const prefs = new JB.core.Store('jb.osi');  prefs.set('speed', 2);  prefs.get('speed', 1);
 */
(function (JB) {
  'use strict';
  var api = JB.module('core.Store', function () {
    function backend() {
      try {
        const ls = globalThis.localStorage;
        const k = '__jb_probe__';
        ls.setItem(k, '1'); ls.removeItem(k);
        return ls;
      } catch (e) {
        const mem = new Map();
        return { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
      }
    }

    class Store {
      /** @param {string} ns  key prefix; '' stores raw keys (used for legacy keys shared with the main site). */
      constructor(ns, storage) { this.ns = ns || ''; this.s = storage || backend(); }
      key(k) { return this.ns ? this.ns + ':' + k : k; }

      get(k, fallback) {
        const raw = this.s.getItem(this.key(k));
        if (raw == null) return fallback;
        try { return JSON.parse(raw); } catch (e) { return raw; }
      }

      set(k, v) {
        try { this.s.setItem(this.key(k), typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; }
      }

      remove(k) { try { this.s.removeItem(this.key(k)); } catch (e) { /* ignore */ } }

      /** Read-modify-write helper. */
      update(k, fn, fallback) { const next = fn(this.get(k, fallback)); this.set(k, next); return next; }
    }
    return Store;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
