/** The source behind the caches. */
JB.module('pg.caching.parts.TrafficSource', (JB) => {
  const { KEYS } = JB.require('pg.caching.parts.TrafficKit');

  class TrafficSource {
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
  }

  return TrafficSource;
});
