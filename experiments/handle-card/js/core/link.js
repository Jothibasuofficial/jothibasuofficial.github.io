/**
 * Link: the page address is the state.
 *   ?u=torvalds&theme=pine&layout=wide&hide=bio,repos
 * Defaults are left out, so links stay short. Unknown values fall back to the default.
 */
JB.module('pg.handleCard.link', (JB) => {
  const O = JB.require('pg.handleCard.options');

  /** Accepts "name", "@name" or a pasted profile address. Returns { handle } or { error }. */
  function readHandle(input) {
    const raw = String(input == null ? '' : input).trim();
    if (!raw) return { error: 'Enter a GitHub username.' };
    const handle = raw.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
    if (!/^[a-z\d][a-z\d_-]{0,38}$/i.test(handle)) return { error: 'Usernames use letters, numbers and hyphens, up to 39 characters.' };
    return { handle };
  }

  function parse(search) {
    const q = new URLSearchParams(search);
    const known = O.sections.map((s) => s.id);
    const hide = (q.get('hide') || '').split(',');
    return {
      handle: readHandle(q.get('u')).handle || O.sample,
      theme: O.theme(q.get('theme')).id,
      layout: O.layout(q.get('layout')).id,
      hide: known.filter((id) => hide.includes(id)),
    };
  }

  function query(state) {
    const parts = ['u=' + encodeURIComponent(state.handle)];
    if (state.theme !== O.defaults.theme) parts.push('theme=' + state.theme);
    if (state.layout !== O.defaults.layout) parts.push('layout=' + state.layout);
    if (state.hide.length) parts.push('hide=' + state.hide.join(','));
    return '?' + parts.join('&');
  }

  return { readHandle, parse, query };
});
