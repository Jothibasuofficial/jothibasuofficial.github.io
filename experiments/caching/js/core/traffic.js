/**
 * Traffic: a live, simulated production load for the current lesson and mode.
 * Many users send requests through real Cache instances; misses take time at the
 * source, concurrent misses pile up (a stampede) and writes make copies stale.
 * Pure: advance it with step(seconds) and pass a seeded rng for repeatable runs.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.caching.Traffic', function (JB) {
    const Cache = JB.require('pg.caching.Cache');
    const FILES = ['/index.html', '/app.js', '/app.css', '/img/hero.webp', '/api/products', '/fonts/inter.woff2'];
    const KEYS = ['home:feed', 'product:42', 'user:1001', 'cart:1001', 'product:7', 'user:2044', 'search:shoes', 'product:99'];
    const LESSONS = {
      'browser-cache': { ttl: 6, browser: true, off: 'no-store' },
      revalidation: { ttl: 4, browser: true, etag: 'etag', change: 9 },
      swr: { ttl: 4, browser: true, edge: true, swr: 'swr', change: 9 },
      'cache-busting': { ttl: 3600, browser: true, edge: true, change: 14, hashed: 'hashed' },
      'cache-aside': { ttl: 8, edge: true, off: 'off' },
      invalidation: { ttl: 10, edge: true, change: 1.5, writes: true },
      eviction: { ttl: 3600, edge: true, capacity: 3, scan: true },
      stampede: { ttl: 5, edge: true, off: 'off', lock: 'lock', early: 'early', hot: 0.8, cost: 600 }, // an expensive query
    };

    class Traffic {
      constructor(lessonId, mode, opts) {
        this.rng = (opts && opts.rng) || Math.random;
        this.rate = (opts && opts.rate) || 60;
        this.configure(lessonId, mode);
      }

      configure(lessonId, mode) {
        const p = LESSONS[lessonId];
        if (!p) throw new RangeError('Unknown lesson "' + lessonId + '"');
        this.id = lessonId; this.mode = mode; this.p = p;
        this.ui = !!p.browser;
        this.names = this.ui ? FILES : KEYS;
        this.now = 0; this.debt = 0; this.walk = 0; this.nextAge = 1; this.nextChange = p.change || Infinity;
        this.versions = new Map(this.names.map((n) => [n, 1]));
        this.users = Array.from({ length: 8 }, () => new Cache());
        this.edge = new Cache(p.capacity ? { capacity: p.capacity, policy: mode, remember: mode === 'lfu' } : {});
        this.inflight = [];
        this.history = [];
        this.bucket = this.newBucket(0);
      }

      newBucket(t) { return { t, requests: 0, hits: 0, source: 0, stale: 0, ms: [] }; }
      jitter(ms) { return ms * (0.75 + this.rng() * 0.6); }
      /** The source slows down as reads queue up. */
      sourceMs() { return this.jitter((this.p.cost || (this.ui ? 180 : 60)) * (1 + Math.min(2, Math.max(0, this.inflight.length - 6) / 12))); }

      pick() {
        const r = this.rng();
        if (this.p.hot && r < this.p.hot) return this.names[0];
        if (this.p.scan && (this.now % 4) < 1.2) return this.names[this.walk++ % this.names.length];             // a batch job walks every key
        return this.names[Math.floor(Math.pow(this.rng(), 2.2) * this.names.length)];                          // a few keys are popular
      }

      /** Start a read at the source; the cache is filled when it completes. */
      fetch(key, name, user) {
        const ms = this.sourceMs();
        this.inflight.push({ key, readyAt: this.now + ms / 1000, version: this.versions.get(name), user });
        this.bucket.source++;
        return ms;
      }

      settle() {
        this.inflight = this.inflight.filter((f) => {
          if (f.readyAt > this.now) return true;
          if (this.mode !== this.p.off) {
            if (this.p.edge) this.edge.set(f.key, f.version, this.now, this.p.ttl);
            if (f.user != null) this.users[f.user].set(f.key, f.version, this.now, this.p.ttl);
          }
          return false;
        });
      }

      write() {
        const name = this.ui ? '/app.js' : KEYS[Math.floor(this.rng() * 3)];
        this.versions.set(name, this.versions.get(name) + 1);
        if (!this.p.writes) return null;
        if (this.mode === 'delete') this.edge.delete(name);
        if (this.mode === 'through') this.edge.set(name, this.versions.get(name), this.now, this.p.ttl);
        return name;
      }

      request() {
        const p = this.p, name = this.pick();
        const user = p.browser ? Math.floor(this.rng() * this.users.length) : null;
        const version = this.versions.get(name);
        const key = this.mode === p.hashed ? name + '?h=' + version : name;
        const ev = { t: this.now, method: 'GET', path: key, status: 200, cache: 'MISS', node: 2, ms: 0, stale: false };
        const done = (cache, node, ms, seen) => {
          Object.assign(ev, { cache, node, ms: Math.max(1, Math.round(ms)), stale: seen < version });
          const b = this.bucket;
          b.requests++; b.ms.push(ev.ms);
          if (cache !== 'MISS' && cache !== 'BYPASS') b.hits++;
          if (ev.stale) b.stale++;
          return ev;
        };
        if (this.mode === p.off) return done('BYPASS', 2, this.fetch(key, name, user), version);

        const own = user != null ? this.users[user].get(key) : null;
        if (Cache.fresh(own, this.now)) return done('BROWSER', 0, this.jitter(2), own.version);

        const entry = p.edge ? this.edge.get(key) : own;
        const nearMs = this.jitter(this.ui ? 24 : 2);
        const keep = (v) => { if (user != null) this.users[user].set(key, v, this.now, p.ttl); };
        const busy = this.inflight.find((f) => f.key === key);

        if (p.edge && Cache.fresh(entry, this.now)) {
          if (this.mode === p.early && entry.expiresAt - this.now < 1.2 && !busy) this.fetch(key, name, null);
          keep(entry.version);
          return done('HIT', 1, nearMs, entry.version);
        }
        if (entry && this.mode === p.etag && entry.version === version) {
          keep(version); ev.status = 304;
          this.bucket.source++;
          return done('REVALIDATED', 2, this.sourceMs() * 0.45, version);
        }
        if (entry && this.mode === p.swr && this.now - entry.expiresAt < 30) {
          if (!busy) this.fetch(key, name, null);
          keep(entry.version);
          return done('STALE', 1, nearMs, entry.version);
        }
        if (busy && this.mode === p.lock) return done('WAIT', 1, (busy.readyAt - this.now) * 1000 + nearMs, busy.version);
        return done('MISS', 2, this.fetch(key, name, user) + (p.edge ? nearMs : 0), version);
      }

      /** Advance the clock; returns the events that happened. */
      step(dt) {
        const events = [];
        const slice = 0.05;
        for (let left = Math.min(dt, 2); left > 1e-9; left -= slice) {
          const d = Math.min(slice, left);
          this.now += d;
          this.settle();
          if (this.now >= this.nextAge) { this.nextAge += 1; const f = this.edge.freq; if (f) f.forEach((n, k) => f.set(k, n * 0.7)); } // LFU counts fade
          if (this.now >= this.nextChange) {
            this.nextChange += this.p.change;
            const name = this.write();
            if (name) events.push({ t: this.now, method: 'PUT', path: name, status: 200, cache: 'WRITE', node: 2, ms: Math.round(this.jitter(40)), stale: false });
          }
          this.debt += this.rate * d;
          for (; this.debt >= 1; this.debt--) events.push(this.request());
          if (this.now - this.bucket.t >= 1) {
            this.history.push(this.bucket);
            if (this.history.length > 60) this.history.shift();
            this.bucket = this.newBucket(this.now);
          }
        }
        return events;
      }

      /** Figures over the last `seconds` full seconds. */
      metrics(seconds) {
        const rows = this.history.slice(-(seconds || 5));
        const sum = (k) => rows.reduce((a, b) => a + b[k], 0);
        const ms = rows.flatMap((b) => b.ms).sort((a, b) => a - b);
        const n = sum('requests'), span = rows.length || 1;
        return {
          rps: Math.round(n / span),
          hit: n ? Math.round((sum('hits') / n) * 100) : 0,
          p95: ms.length ? ms[Math.floor(ms.length * 0.95)] : 0,
          source: Math.round(sum('source') / span),
          stale: n ? Math.round((sum('stale') / n) * 100) : 0,
        };
      }

      contents() { return (this.p.edge ? this.edge : this.users[0]).entries(this.now); }
    }
    return Traffic;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
