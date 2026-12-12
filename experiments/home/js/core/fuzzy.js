/**
 * Fuzzy: subsequence matcher for the command palette ("evlp" finds "Event loop").
 * Scores reward consecutive characters and word starts; returns matched indices
 * so the UI can highlight them.
 */
(function (JB) {
  'use strict';
  var api = JB.module('home.fuzzy', function () {
    /** @returns {{score:number, hits:number[]}|null} */
    function match(query, text) {
      const q = String(query || '').toLowerCase().replace(/\s+/g, '');
      const t = String(text || '');
      const lower = t.toLowerCase();
      if (!q) return { score: 0, hits: [] };
      let score = 0, ti = 0, prev = -2;
      const hits = [];
      for (let qi = 0; qi < q.length; qi++) {
        const idx = lower.indexOf(q[qi], ti);
        if (idx < 0) return null;
        let s = 1;
        if (idx === prev + 1) s += 3;                          // consecutive
        if (idx === 0 || /[\s\-_/&.]/.test(t[idx - 1])) s += 4; // word start
        if (t[idx] !== lower[idx] && t[idx] === q[qi].toUpperCase()) s += 1; // camel hump
        score += s - Math.min(3, (idx - ti) * 0.15);           // gap penalty
        hits.push(idx); prev = idx; ti = idx + 1;
      }
      if (lower.startsWith(q)) score += 6;
      if (lower.includes(q)) score += 4;
      return { score, hits };
    }

    /** Rank items by best field match; `fields(item)` returns [primary, ...secondary] strings. */
    function rank(items, query, fields) {
      if (!String(query || '').trim()) return items.map((item) => ({ item, score: 0, hits: [] }));
      return items.map((item) => {
        const fs = fields(item);
        let best = null;
        fs.forEach((f, i) => { const m = match(query, f); if (m && (!best || m.score * (i ? 0.6 : 1) > best.score)) best = { score: m.score * (i ? 0.6 : 1), hits: i ? [] : m.hits }; });
        return best ? { item, score: best.score, hits: best.hits } : null;
      }).filter(Boolean).sort((a, b) => b.score - a.score);
    }

    /** Wrap matched indices in <mark>, escaping everything. */
    function highlight(text, hits, esc) {
      const set = new Set(hits);
      return Array.from(String(text)).map((c, i) => (set.has(i) ? '<mark>' + esc(c) + '</mark>' : esc(c))).join('');
    }

    return { match, rank, highlight };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
