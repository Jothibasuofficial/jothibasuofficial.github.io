/**
 * Link: the page address is the state.
 *   ?u=torvalds&site=gitlab&theme=aurora&pattern=knot&layout=wide&year=2024&hide=bio,repos
 * A link with a username shows only the card, in full view. The editor marks its own address with `edit`.
 * Defaults are left out, so links stay short. Unknown values fall back to the default. `hide=none` shows every section.
 */
JB.module('pg.handleCard.link', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const sites = JB.require('pg.handleCard.siteList');

  /**
   * Accepts "name", "@name" or a pasted profile address of any site; an address also picks its site.
   * Returns { handle, site } or { error }.
   */
  function readHandle(input, siteId) {
    const raw = String(input == null ? '' : input).trim();
    const site = sites.owner(raw) || sites.byId(siteId);
    if (!raw) return { error: 'Enter a ' + site.name + ' username.' };
    const handle = site.read(raw);
    return handle ? { handle, site: site.id } : { error: site.rule };
  }

  function parse(search) {
    const q = new URLSearchParams(search);
    const known = O.sections.map((s) => s.id);
    const hide = (q.get('hide') || '').split(','), hidden = known.filter((id) => hide.includes(id)), year = Number(q.get('year'));
    const { handle, site } = readHandle(q.get('u'), q.get('site'));
    return {
      edit: q.has('edit') || !handle,
      handle: handle || O.sample,
      site: site || O.defaults.site,
      theme: O.theme(q.get('theme')).id,
      pattern: O.pattern(q.get('pattern')).id,
      layout: O.layout(q.get('layout')).id,
      year: Number.isInteger(year) && year >= 2005 && year <= new Date().getUTCFullYear() ? year : O.defaults.year,
      hide: hidden.length || hide.includes('none') ? hidden : O.defaults.hide.slice(),
    };
  }

  /** The link to share: always the full view. */
  function query(state) {
    const parts = ['u=' + encodeURIComponent(state.handle)];
    if (state.site !== O.defaults.site) parts.push('site=' + state.site);
    if (state.theme !== O.defaults.theme) parts.push('theme=' + state.theme);
    if (state.pattern !== O.defaults.pattern) parts.push('pattern=' + state.pattern);
    if (state.layout !== O.defaults.layout) parts.push('layout=' + state.layout);
    if (state.year && sites.byId(state.site).years) parts.push('year=' + state.year);
    if (state.hide.join() !== O.defaults.hide.join()) parts.push('hide=' + (state.hide.join(',') || 'none'));
    return '?' + parts.join('&');
  }

  /** The address of the page as it is now. */
  const address = (state) => query(state) + (state.edit ? '&edit' : '');

  return { readHandle, parse, query, address };
});
