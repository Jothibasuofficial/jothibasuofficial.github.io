/**
 * Cache: a small key-value cache on a virtual clock, with a size limit and an
 * eviction policy. Pure and deterministic: callers pass the time in.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.caching.Cache', function () {
    class Cache {
      constructor(opts) {
        const o = Object.assign({ capacity: Infinity, policy: 'lru' }, opts);
        this.capacity = o.capacity; this.policy = o.policy;
        this.map = new Map(); this.seq = 0;
        this.freq = o.remember ? new Map() : null; // how often each key is asked for, even while not cached
      }
      /** The entry for `key` (fresh or stale) or null. Counts as a use. */
      get(key) {
        const e = this.map.get(key);
        if (this.freq) this.freq.set(key, (this.freq.get(key) || 0) + 1);
        if (!e) return null;
        e.used = ++this.seq; e.hits++;
        return e;
      }
      /** Store a value; returns the evicted key, if any. */
      set(key, version, now, ttl) {
        let evicted = null;
        const old = this.map.get(key);
        if (!old && this.map.size >= this.capacity) {
          const rank = { lru: (e) => e.used, fifo: (e) => e.added, lfu: (e) => e.hits * 1e6 + e.used }[this.policy];
          if (this.freq) this.map.forEach((e, k) => { e.hits = this.freq.get(k) || 0; });
          evicted = [...this.map].sort((a, b) => rank(a[1]) - rank(b[1]))[0][0];
          this.map.delete(evicted);
        }
        const n = ++this.seq;
        this.map.set(key, { version, storedAt: now, expiresAt: now + ttl, added: old ? old.added : n, used: n, hits: old ? old.hits : 1 });
        return evicted;
      }
      delete(key) { return this.map.delete(key); }
      clear() { this.map.clear(); }
      static fresh(e, now) { return !!e && now < e.expiresAt; }
      entries(now) { return [...this.map].map(([key, e]) => ({ key, version: e.version, fresh: now < e.expiresAt, left: Math.max(0, e.expiresAt - now) })); }
    }
    return Cache;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
