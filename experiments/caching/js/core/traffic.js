/**
 * Traffic: a live, simulated production load for the current lesson and mode.
 * Many users send requests through real Cache instances; misses take time at the
 * source, concurrent misses pile up (a stampede) and writes make copies stale.
 * Pure: advance it with step(seconds) and pass a seeded rng for repeatable runs.
 */
JB.module('pg.caching.Traffic', (JB) => {
  const Cache = JB.require('pg.caching.Cache');
  const { KEYS } = JB.require('pg.caching.parts.TrafficKit');
  const TrafficRequests = JB.require('pg.caching.parts.TrafficRequests');

  const FILES = ['/index.html', '/app.js', '/app.css', '/img/hero.webp', '/api/products', '/fonts/inter.woff2'];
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

  class Traffic extends TrafficRequests {
    constructor(lessonId, mode, opts) {
      super();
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
