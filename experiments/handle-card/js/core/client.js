/**
 * Client: asks a site for a profile and keeps the answer in localStorage.
 *   - a saved card is reused for an hour before asking again
 *   - when a site cannot answer, a saved copy up to a week old is shown instead
 *   - after a request limit nothing more is sent to that site until it resets, unless the visitor asks for it
 *
 * load() resolves { model, at, from: 'network' | 'cache' | 'saved', problem? } or throws ProfileError.
 */
JB.module('pg.handleCard.client', (JB) => {
  const O = JB.require('pg.handleCard.options');

  class ProfileError extends Error {
    /** kind: 'not-found' | 'private' | 'rate-limit' | 'offline' | 'server' */
    constructor(kind, resetAt) { super(kind); this.name = 'ProfileError'; this.kind = kind; this.resetAt = resetAt || 0; }
  }

  class Client {
    constructor(opts) {
      const o = opts || {};
      this.fetch = o.fetch || ((...a) => globalThis.fetch(...a));
      this.now = o.now || Date.now;
      this.store = o.store || new JB.core.Store('jb.handle-card');
      ['cards', 'limited-until'].forEach((old) => this.store.remove(old)); // from when there was only GitHub
    }

    /** What a site uses to ask: json(url), page(url) with headers, maybe(url) for parts a card can do without. */
    api(site, signal) {
      const page = async (url) => {
        let res;
        try { res = await this.fetch(url, { signal }); } catch (e) { if (e.name === 'AbortError') throw e; throw new ProfileError('offline'); }
        const header = (name) => res.headers.get(name), body = await res.json().catch((e) => { if (e.name === 'AbortError') throw e; return null; });
        if (res.ok) return { body, header };
        const { kind, wait, until } = site.problem(res.status, header, body);
        if (kind !== 'rate-limit') throw new ProfileError(kind);
        const resetAt = until || this.now() + wait * 1000;
        this.store.set('limited-' + site.id, resetAt);
        throw new ProfileError(kind, resetAt);
      };
      const json = async (url) => (await page(url)).body;
      const maybe = (url) => json(url).catch((e) => { if (e.name === 'AbortError') throw e; return null; });
      return { page, json, maybe, now: this.now, fail: (kind) => { throw new ProfileError(kind); } };
    }

    async load(site, handle, opts) {
      const { fresh, signal } = opts || {};
      const saved = this.read(site, handle);
      const age = saved ? this.now() - saved.at : Infinity;
      if (!fresh && saved && age < (saved.model.activity ? O.cache.ttl : O.cache.partialTtl)) return { model: saved.model, at: saved.at, from: 'cache' };
      try {
        const until = Number(this.store.get('limited-' + site.id, 0));
        if (!fresh && until > this.now()) throw new ProfileError('rate-limit', until);
        this.store.remove('limited-' + site.id);
        const model = await site.card(handle, this.api(site, signal)), at = this.now();
        [handle, model.handle].forEach((name) => this.write(site, name, { at, model })); // a name and a number can lead to one card
        return { model, at, from: 'network' };
      } catch (e) {
        if (e instanceof ProfileError && !['not-found', 'private'].includes(e.kind) && saved) return { model: saved.model, at: saved.at, from: 'saved', problem: e };
        throw e;
      }
    }

    read(site, handle) {
      const hit = this.store.get('profiles', {})[site.key(handle)];
      return hit && hit.model && this.now() - hit.at < O.cache.keep ? hit : null;
    }

    /** Keeps the newest few cards, so storage never grows without end. */
    write(site, handle, entry) {
      this.store.update('profiles', (cards) => Object.fromEntries(
        Object.entries(Object.assign({}, cards, { [site.key(handle)]: entry })).sort((a, b) => b[1].at - a[1].at).slice(0, O.cache.max)), {});
    }
  }

  return { Client, ProfileError };
});
