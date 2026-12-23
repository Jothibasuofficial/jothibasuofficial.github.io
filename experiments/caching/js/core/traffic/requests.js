/** One request on its way. */
JB.module('pg.caching.parts.TrafficRequests', (JB) => {
  const Cache = JB.require('pg.caching.Cache');
  const TrafficSource = JB.require('pg.caching.parts.TrafficSource');

  class TrafficRequests extends TrafficSource {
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
  }

  return TrafficRequests;
});
