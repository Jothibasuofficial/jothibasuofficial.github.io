/**
 * GitHub client: three public requests per card, no sign-in, answers kept in localStorage.
 *
 * Without a token GitHub allows 60 requests an hour per network, so:
 *   - a saved card is reused for an hour before asking again
 *   - when the limit is hit, a saved copy up to a week old is shown instead
 *   - until the limit resets no new request is sent, unless the visitor asks for one
 *
 * load() resolves { model, at, from: 'network' | 'cache' | 'saved', problem? } or throws GitHubError.
 */
JB.module('pg.handleCard.github', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const profile = JB.require('pg.handleCard.profile');
  const API = 'https://api.github.com/users/';

  class GitHubError extends Error {
    /** kind: 'not-found' | 'rate-limit' | 'offline' | 'server' */
    constructor(kind, resetAt) { super(kind); this.name = 'GitHubError'; this.kind = kind; this.resetAt = resetAt || 0; }
  }

  class GitHub {
    constructor(opts) {
      const o = opts || {};
      this.fetch = o.fetch || ((...a) => globalThis.fetch(...a));
      this.now = o.now || Date.now;
      this.store = o.store || new JB.core.Store('jb.handle-card');
    }

    async get(path, signal) {
      let res;
      try { res = await this.fetch(API + path, { signal, headers: { Accept: 'application/vnd.github+json' } }); }
      catch (e) { if (e.name === 'AbortError') throw e; throw new GitHubError('offline'); }
      if (res.ok) return res.json();
      if (res.status === 404) throw new GitHubError('not-found');
      const wait = Number(res.headers.get('retry-after'));
      if (res.status === 429 || (res.status === 403 && (wait || res.headers.get('x-ratelimit-remaining') === '0'))) {
        const resetAt = wait ? this.now() + wait * 1000 : Number(res.headers.get('x-ratelimit-reset')) * 1000 || this.now() + 60e3;
        this.store.set('limited-until', resetAt);
        throw new GitHubError('rate-limit', resetAt);
      }
      throw new GitHubError('server');
    }

    async request(handle, signal) {
      const id = encodeURIComponent(handle);
      const user = await this.get(id, signal); // first and alone: an unknown name costs one request, not three
      const [repos, events] = await Promise.all([
        user.public_repos ? this.get(id + '/repos?per_page=100&sort=pushed', signal) : [],
        this.get(id + '/events/public?per_page=100', signal).catch((e) => { if (e.name === 'AbortError') throw e; return null; }), // the card is still true without it
      ]);
      return profile.shape(user, repos, events, this.now());
    }

    async load(handle, opts) {
      const { fresh, signal } = opts || {};
      const saved = this.read(handle);
      const age = saved ? this.now() - saved.at : Infinity;
      if (!fresh && saved && age < (saved.model.activity ? O.cache.ttl : O.cache.partialTtl)) return { model: saved.model, at: saved.at, from: 'cache' };
      try {
        const until = Number(this.store.get('limited-until', 0));
        if (!fresh && until > this.now()) throw new GitHubError('rate-limit', until);
        const model = await this.request(handle, signal);
        this.store.remove('limited-until');
        const at = this.now();
        this.write(handle, { at, model });
        return { model, at, from: 'network' };
      } catch (e) {
        if (e instanceof GitHubError && e.kind !== 'not-found' && saved) return { model: saved.model, at: saved.at, from: 'saved', problem: e };
        throw e;
      }
    }

    read(handle) {
      const hit = this.store.get('cards', {})[handle.toLowerCase()];
      return hit && hit.model && this.now() - hit.at < O.cache.keep ? hit : null;
    }

    /** Keeps the newest few cards, so storage never grows without end. */
    write(handle, entry) {
      this.store.update('cards', (cards) => Object.fromEntries(
        Object.entries(Object.assign({}, cards, { [handle.toLowerCase()]: entry })).sort((a, b) => b[1].at - a[1].at).slice(0, O.cache.max)), {});
    }
  }

  return { GitHub, GitHubError };
});
