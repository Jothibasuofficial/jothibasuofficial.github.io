/**
 * CatalogView: pure state -> result mapping for the catalogue grid.
 * Holds no DOM; the UI layer renders whatever `compute()` returns. This keeps
 * filtering, sorting, counts and URL sync deterministic and unit-tested.
 */
(function (JB) {
  'use strict';
  var api = JB.module('home.CatalogView', function (JB) {
    const { Catalog } = JB.require('catalog');
    const SORTS = {
      featured: null, // catalogue order is the curated order
      az: (a, b) => a.name.localeCompare(b.name),
      status: (a, b) => (a.status === 'live' ? 0 : 1) - (b.status === 'live' ? 0 : 1) || a.name.localeCompare(b.name),
    };

    class CatalogView {
      constructor(entries, state) {
        this.entries = entries.slice();
        this.state = Object.assign({ category: 'All', query: '', sort: 'featured' }, state);
      }

      set(patch) {
        const next = Object.assign({}, this.state, patch);
        if (!SORTS.hasOwnProperty(next.sort)) next.sort = 'featured';
        const changed = Object.keys(next).some((k) => next[k] !== this.state[k]);
        this.state = next;
        return changed;
      }

      /** Ordered entries that pass the current filters. */
      compute() {
        const { category, query, sort } = this.state;
        const list = this.entries.filter((e) => Catalog.matches(e, query, category));
        return SORTS[sort] ? list.sort(SORTS[sort]) : list;
      }

      /** Human summary for the live region, e.g. "3 playgrounds in AI & ML matching “token”". */
      summary(n) {
        const { category, query } = this.state;
        return n + (n === 1 ? ' playground' : ' playgrounds') + (category !== 'All' ? ' in ' + category : '') + (query.trim() ? ' matching “' + query.trim() + '”' : '');
      }

      /** Serialise to / from a URL query string so filtered views are shareable. */
      toQuery() {
        const p = new URLSearchParams();
        if (this.state.category !== 'All') p.set('topic', this.state.category);
        if (this.state.query.trim()) p.set('q', this.state.query.trim());
        if (this.state.sort !== 'featured') p.set('sort', this.state.sort);
        const s = p.toString();
        return s ? '?' + s : '';
      }

      static fromQuery(search, categories) {
        const p = new URLSearchParams(search || '');
        const topic = p.get('topic');
        return {
          category: topic && (!categories || categories.includes(topic)) ? topic : 'All',
          query: p.get('q') || '',
          sort: SORTS.hasOwnProperty(p.get('sort')) ? p.get('sort') : 'featured',
        };
      }
    }
    CatalogView.SORTS = Object.keys(SORTS);
    return CatalogView;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
