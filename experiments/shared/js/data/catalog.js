/**
 * Catalog: read-only queries over PLAYGROUND_CATALOG (assets/js/playgrounds.js).
 * Pure functions only, so the catalogue page, the playground chrome, the build
 * script and the tests all agree on filtering, ordering and validation.
 */
(function (JB) {
  'use strict';
  var api = JB.module('catalog', function () {
    const STATUSES = ['live', 'soon', 'planned'];
    const STATUS_LABEL = { live: 'Live', soon: 'Coming soon', planned: 'Planned' };

    class Catalog {
      constructor(entries) {
        if (!Array.isArray(entries)) throw new TypeError('Catalog expects an array (is assets/js/playgrounds.js loaded?)');
        this.entries = entries.slice();
      }

      all() { return this.entries.slice(); }
      live() { return this.entries.filter((e) => e.status === 'live'); }
      byId(id) { return this.entries.find((e) => e.id === id) || null; }

      /** Categories in first-seen order with counts, prefixed by an "All" bucket. */
      categories() {
        const map = new Map();
        this.entries.forEach((e) => map.set(e.category, (map.get(e.category) || 0) + 1));
        return [{ name: 'All', count: this.entries.length }].concat([...map].map(([name, count]) => ({ name, count })));
      }

      /** Wrap-around previous / next among live playgrounds. */
      neighbors(id) {
        const live = this.live();
        const i = live.findIndex((e) => e.id === id);
        if (i < 0 || live.length < 2) return { prev: null, next: null, index: i, total: live.length };
        return { prev: live[(i - 1 + live.length) % live.length], next: live[(i + 1) % live.length], index: i, total: live.length };
      }

      /** Lower-cased text a search query is matched against. */
      static haystack(e) {
        return [e.name, e.category, e.summary, (e.tags || []).join(' '), STATUS_LABEL[e.status] || ''].join(' ').toLowerCase();
      }

      /** Every whitespace-separated term must appear (AND search). */
      static matches(e, query, category) {
        if (category && category !== 'All' && e.category !== category) return false;
        const terms = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
        const hay = Catalog.haystack(e);
        return terms.every((t) => hay.includes(t));
      }

      filter(query, category) { return this.entries.filter((e) => Catalog.matches(e, query, category)); }

      /** Path to a playground from a page `depth` folders below experiments/ (0 = experiments/index.html). */
      href(e, depth) { return e.path ? '../'.repeat(depth || 0) + e.path : null; }

      /** Returns a list of human-readable problems; empty means valid. */
      static validate(entries) {
        const errs = [];
        const seen = new Set();
        entries.forEach((e, i) => {
          const at = 'entry ' + i + (e && e.id ? ' (' + e.id + ')' : '');
          if (!e || typeof e !== 'object') { errs.push(at + ': not an object'); return; }
          ['id', 'name', 'category', 'status', 'icon', 'color', 'summary'].forEach((k) => { if (!e[k]) errs.push(at + ': missing "' + k + '"'); });
          if (e.id && !/^[a-z0-9-]+$/.test(e.id)) errs.push(at + ': id must be kebab-case');
          if (seen.has(e.id)) errs.push(at + ': duplicate id'); seen.add(e.id);
          if (e.status && !STATUSES.includes(e.status)) errs.push(at + ': unknown status "' + e.status + '"');
          if (e.color && !/^#[0-9a-f]{6}$/i.test(e.color)) errs.push(at + ': color must be #rrggbb');
          if (e.icon && !/^fa-[a-z0-9-]+$/.test(e.icon)) errs.push(at + ': icon must be a Font Awesome class like fa-bolt');
          if (e.status === 'live' && !e.path) errs.push(at + ': live playgrounds need a path');
          if (e.status === 'live' && !e.cta) errs.push(at + ': live playgrounds need a cta label');
          if (!Array.isArray(e.tags) || !e.tags.length) errs.push(at + ': tags must be a non-empty array');
        });
        return errs;
      }
    }

    Catalog.STATUS_LABEL = STATUS_LABEL;
    const instance = typeof globalThis.PLAYGROUND_CATALOG !== 'undefined' ? new Catalog(globalThis.PLAYGROUND_CATALOG) : null;
    return { Catalog, catalog: instance, STATUS_LABEL };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
