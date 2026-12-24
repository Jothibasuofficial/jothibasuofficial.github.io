/**
 * Site: a place with public profiles that a browser may read without a sign-in. One subclass for each.
 *   card(handle, api) -> the model of a card; `api` asks the site, see client.js
 *   year(handle, year, api) -> { calendar, overview } as promises, for a site with `years`: null is not there, undefined did not come
 * To add a site: a subclass here, an entry in ../sites.js and its file in bundle.json.
 */
JB.module('pg.handleCard.sites.Site', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { tidy } = JB.require('pg.handleCard.profile');

  class Site {
    /**
     * def: id, name, icon (Font Awesome), home: 'github.com/' (address before the username),
     *   valid: what a username looks like, rule: the same in words, hint: placeholder of the field,
     *   labels: { mix, top, none }, mark: 'star' | 'heart' | 'up' (what a score counts),
     *   pictures: false when the site does not let other pages copy its avatars, 'none' when it has none,
     *   extras: which of the sections 'calendar' and 'overview' it has, years: true when a visitor can pick their year,
     *   limit, why: name and reason of the request limit, caseful: true when MIRA is not mira
     */
    constructor(def) {
      Object.assign(this, { mark: 'star', hint: 'username', pictures: true, extras: [], years: false, caseful: false, limit: 'request limit', why: def.name + ' answers a limited number of requests at a time.' }, def);
    }

    /** The part after `home`, if this text is an address of the site. */
    path(text) {
      const bare = text.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
      return bare.toLowerCase().startsWith(this.home) ? bare.slice(this.home.length) : null;
    }

    /** Just the name in "name", "@name" or an address. */
    bare(text) {
      const own = this.path(text);
      return (own === null ? text : own.replace(/[/?#&].*$/, '')).replace(/^@/, '').trim();
    }

    /** A clean username, or '' when the text cannot be one. */
    read(text) { const name = this.bare(text); return this.valid.test(name) ? name : ''; }

    address(handle) { return 'https://' + this.home + encodeURIComponent(handle); }
    key(handle) { return this.id + ':' + (this.caseful ? handle : handle.toLowerCase()); }

    /** What an unsuccessful answer means: { kind, wait: seconds }. */
    problem(status, header) {
      if (status === 404) return { kind: 'not-found' };
      if (status === 429) return { kind: 'rate-limit', wait: Number(header('retry-after')) || 60 };
      return { kind: 'server' };
    }

    /** Fills in what every card has. */
    model(m) {
      const website = String(m.website || '').trim();
      const link = /^https?:\/\//i.test(website) ? website : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(website) ? 'https://' + website : '';
      return Object.assign({ place: '', since: null, avatar: '', mix: [], top: [], activity: null, calendar: null, overview: null }, m, {
        v: O.cache.version,
        site: this.id, handle: m.handle || m.login, name: tidy(m.name) || m.login, bio: tidy(m.bio), place: tidy(m.place), website: link,
      });
    }
  }
  return Site;
});
