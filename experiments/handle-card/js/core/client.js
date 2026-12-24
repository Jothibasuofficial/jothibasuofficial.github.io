/**
 * Client: asks a site for a profile and keeps the answer in localStorage.
 *   - a saved card is reused for an hour before asking again
 *   - when a site cannot answer, a saved copy up to a week old is shown instead
 *   - after a request limit nothing more is sent to that site until it resets, unless the visitor asks for it
 *
 * year() asks for the calendar and overview of a year, and hands over each part as it comes.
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

    /**
     * What a site uses to ask: json(url), page(url) with headers, maybe(url) for parts a card can do without,
     * extra(url, headers) -> { status, text } or null for such parts from elsewhere, with missing(e) for what is not readable.
     */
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
      const missing = (e) => { if (e.name === 'AbortError') throw e; };
      const extra = (url, headers) => Promise.race([
        this.fetch(url, { signal, headers }).then(async (res) => ({ status: res.status, text: await res.text() })).catch((e) => { missing(e); return null; }),
        new Promise((done) => { const t = setTimeout(done, O.cache.extra, null); if (t.unref) t.unref(); }),
      ]);
      return { page, json, maybe, extra, missing, now: this.now, fail: (kind) => { throw new ProfileError(kind); } };
    }

    async load(site, handle, opts) {
      const { fresh, signal } = opts || {};
      const saved = this.read(site, handle);
      const age = saved ? this.now() - saved.at : Infinity;
      const good = !saved || saved.model.v !== O.cache.version ? 0 : saved.model.activity ? O.cache.ttl : O.cache.partialTtl;
      if (!fresh && saved && age < good) return { model: saved.model, at: saved.at, from: 'cache' };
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

    /** `got(id, part)` is called for each part: null is not there, undefined did not come this time. */
    async year(site, handle, year, opts, got) {
      const { fresh, signal } = opts || {}, key = site.key(handle) + '/' + (year || 'last');
      const saved = this.store.get('years', {})[key], past = year && year < new Date(this.now()).getUTCFullYear();
      if (!fresh && saved && this.now() - saved.at < (!saved.full ? O.cache.partialTtl : past ? O.cache.keep : O.cache.ttl)) { site.extras.forEach((id) => got(id, saved.parts[id])); return; }
      const parts = {}, old = (saved && saved.parts) || {};
      await Promise.all(Object.entries(site.year(handle, year, this.api(site, signal))).map(async ([id, asked]) => {
        parts[id] = await asked;
        got(id, parts[id] === undefined ? old[id] : parts[id]);
      }));
      const came = Object.entries(parts).filter(([, p]) => p !== undefined);
      this.keep('years', key, { at: this.now(), full: came.length === site.extras.length, parts: Object.assign(old, Object.fromEntries(came)) }, O.cache.years);
    }
    write(site, handle, entry) { this.keep('profiles', site.key(handle), entry, O.cache.max); }

    /** Keeps the newest few, so storage never grows without end. */
    keep(list, key, entry, max) {
      this.store.update(list, (all) => Object.fromEntries(Object.entries(Object.assign({}, all, { [key]: entry })).sort((a, b) => b[1].at - a[1].at).slice(0, max)), {});
    }
  }

  return { Client, ProfileError };
});
