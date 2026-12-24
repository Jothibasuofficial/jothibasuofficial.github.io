/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/options.js ---- */
/** Handle Card options: themes, patterns, shapes, sections and limits. Everything a link can carry is defined here. */
JB.module('pg.handleCard.options', () => {
  /**
   * Finishes. Each is a lit material, not a flat colour:
   *   base   colour stops of the surface, from top left to bottom right
   *   lights soft light sources [x, y, radius, colour, strength]; positions are shares of the card
   *   foil   four colours of the engraving, the bezel and the language bar
   *   grain  surface texture: 'fine' or 'brushed'
   * `text` and `muted` meet WCAG AA everywhere on the lit surface (see tests).
   */
  const themes = [
    { id: 'obsidian', name: 'Obsidian', base: ['#080914', '#10122a'], lights: [[0.78, 0.36, 0.52, '#5546ff', 0.5], [1, 1, 0.55, '#d92c8a', 0.34], [0, 1.05, 0.5, '#0b7fc4', 0.3]],
      foil: ['#7de3ff', '#8f8cff', '#ee7dff', '#ffb0a8'], ink: ['#ffffff', '#c9ceff'], text: '#ffffff', muted: '#b3b8d9', grain: 'fine' },
    { id: 'indigo', name: 'Indigo', base: ['#0d1c9e', '#1f2fe0'], lights: [[0.92, 0.05, 0.6, '#ff3fae', 0.62], [0.55, 1.1, 0.55, '#0a8fd6', 0.5], [0, 0.95, 0.5, '#5a16c9', 0.6]],
      foil: ['#ffffff', '#b8e6ff', '#ffc9ee', '#ffe59a'], ink: ['#ffffff', '#dfe6ff'], text: '#ffffff', muted: '#dbe2ff', grain: 'fine' },
    { id: 'aurora', name: 'Aurora', base: ['#031a1f', '#05302f'], lights: [[0.78, 0.3, 0.55, '#0fb488', 0.5], [0.45, 1.15, 0.55, '#1683b8', 0.45], [1.05, 1, 0.4, '#8fbf2f', 0.28]],
      foil: ['#8dfbd4', '#45e0c0', '#74d9ff', '#efff9e'], ink: ['#ffffff', '#c4fbe8'], text: '#ffffff', muted: '#c6e8df', grain: 'fine' },
    { id: 'ember', name: 'Ember', base: ['#1a0610', '#3d0d1d'], lights: [[0.82, 0.25, 0.52, '#ff5a1f', 0.55], [1.05, 0.95, 0.5, '#d98a12', 0.4], [0.05, 1.1, 0.55, '#a3145a', 0.5]],
      foil: ['#fff0bf', '#ffc36b', '#ff8a5c', '#ff9fd0'], ink: ['#ffffff', '#ffdcc4'], text: '#ffffff', muted: '#f9ddd6', grain: 'fine' },
    { id: 'gilt', name: 'Gilt', base: ['#0a0908', '#1b1610'], lights: [[0.78, 0.34, 0.46, '#a87621', 0.42], [0, 1.1, 0.5, '#59390c', 0.45]],
      foil: ['#fff4cf', '#e8c266', '#b78a34', '#f8dd93'], ink: ['#fff6dc', '#e5c273'], text: '#fff9ea', muted: '#cbbd98', grain: 'fine' },
    { id: 'titanium', name: 'Titanium', base: ['#f3f4f6', '#c9ced7', '#eef0f3', '#bfc5cf'], lights: [[0.2, -0.1, 0.55, '#ffffff', 0.75], [0.8, 0.4, 0.4, '#ffffff', 0.5]],
      foil: ['#2c3444', '#5b6b8a', '#37426b', '#7a6aa8'], ink: ['#10131a', '#39414f'], text: '#12151c', muted: '#424957', grain: 'brushed' },
    { id: 'porcelain', name: 'Porcelain', base: ['#ffffff', '#f4f2fd'], lights: [[0.95, 0.1, 0.55, '#8fb8ff', 0.62], [1, 1, 0.5, '#ffb0dd', 0.6], [0.5, 1.15, 0.5, '#ffd9a6', 0.55], [0, 0, 0.45, '#c9f2e6', 0.5]],
      foil: ['#2f63f3', '#7b4df0', '#e0369a', '#ee8a1d'], ink: ['#12122a', '#33306e'], text: '#14142b', muted: '#4c4d66', grain: 'fine' },
    { id: 'rose', name: 'Rose', base: ['#fdf0ec', '#eec4bd', '#fbe6e0', '#e3aca8'], lights: [[0.15, -0.1, 0.5, '#ffffff', 0.7], [0.8, 0.36, 0.4, '#fff3ea', 0.6]],
      foil: ['#7c2741', '#b24a5f', '#8a3b7c', '#c9704a'], ink: ['#38101d', '#74283d'], text: '#38101d', muted: '#672c3b', grain: 'brushed' },
  ];

  /** Engravings of the seal. Each is drawn from the username by the file of the same name in core/patterns/. */
  const patterns = [
    { id: 'banknote', name: 'Banknote' }, { id: 'knot', name: 'Knot' }, { id: 'strings', name: 'Strings' }, { id: 'sunflower', name: 'Sunflower' },
    { id: 'contour', name: 'Contour' }, { id: 'facet', name: 'Facet' }, { id: 'circuit', name: 'Circuit' }, { id: 'orbit', name: 'Orbit' },
  ];

  /** `languages` and `repos` are named by the site: languages on GitHub, topics and articles on DEV. `calendar` and `overview` only where the site has them. */
  const sections = [
    { id: 'bio', name: 'Bio and location' },
    { id: 'stats', name: 'Numbers' },
    { id: 'languages', name: 'Languages' },
    { id: 'repos', name: 'Top repositories' },
    { id: 'calendar', name: 'Contributions' },
    { id: 'overview', name: 'Activity overview' },
    { id: 'activity', name: 'Activity bezel' },
  ];

  /** `h` is the least height: a card with everything on it grows. `fits`: the sections a shape has room for. `auto` is wide on large screens and portrait on phones. */
  const ALL = sections.map((s) => s.id);
  const layouts = [
    { id: 'auto', name: 'Fit screen', fits: ALL },
    { id: 'wide', name: 'Wide', w: 1200, h: 630, fits: ALL },
    { id: 'portrait', name: 'Portrait', w: 1080, h: 1350, fits: ALL },
    { id: 'strip', name: 'Strip', w: 1200, h: 300, fits: ['stats', 'activity'] },
  ];

  const defaults = { site: 'github', theme: 'titanium', pattern: 'orbit', layout: 'auto', year: null, hide: ['stats', 'activity'] };
  const find = (list, id, other) => list.find((x) => x.id === id) || list.find((x) => x.id === other);

  return {
    themes, patterns, layouts, sections,
    sample: 'jothibasu-smartaudit',
    defaults,
    theme: (id) => find(themes, id, defaults.theme),
    pattern: (id) => find(patterns, id, defaults.pattern),
    layout: (id) => find(layouts, id, defaults.layout),
    /** ttl: reuse a card; partialTtl: reuse one with parts missing; version: of the model; extra: longest wait for a part a card can do without; years: how many to keep */
    cache: { ttl: 60 * 60e3, partialTtl: 5 * 60e3, version: 3, extra: 12e3, years: 40, keep: 7 * 24 * 60 * 60e3, max: 12 },
    columns: 30, // steps around the bezel
  };
});

/* ---- js/core/year.js ---- */
/** Year: a contribution calendar and what the contributions were. Pure. */
JB.module('pg.handleCard.year', () => {
  const DAY = 864e5;

  /**
   * Days with contributions [{ at: ms, n, level }] as weeks: { year, total, levels }. Without a `year`, the last twelve months.
   * `levels` has one digit from 0 to 4 for each day and starts on a Sunday; days before 1 January are '-'. A site that has
   * no levels of its own gets them from its busiest day. `total` is what the site itself counts, when it says so.
   */
  function calendar(days, now, { year = null, total } = {}) {
    const last = Math.floor((year ? Date.UTC(year, 11, 31) : now) / DAY), first = year ? Date.UTC(year, 0, 1) / DAY : last - 364, start = first - (first + 4) % 7; // day 0 was a Thursday
    const blank = year ? first - start : 0; // squares before 1 January
    const count = new Array(last - start + 1).fill(0), level = [];
    days.forEach((d) => { const i = Math.floor(d.at / DAY) - start; if (i >= blank && i < count.length) { count[i] += d.n; level[i] = d.level; } });
    const peak = Math.max(...count, 1);
    return { year, total: total == null ? count.reduce((s, n) => s + n, 0) : total, levels: count.map((n, i) => (i < blank ? '-' : Math.min(4, level[i] == null ? Math.ceil(4 * n / peak) : level[i]))).join('') };
  }

  /** Shares of the four kinds of work from { name: percent }, or null when there was none. Clockwise from the top, as on GitHub. */
  const KINDS = ['Code review', 'Issues', 'Pull requests', 'Commits'];
  function overview(percents) {
    const list = KINDS.map((name) => ({ name, share: (Number(percents[name]) || 0) / 100 }));
    return list.some((k) => k.share) ? list : null;
  }

  const calendarText = (c) => c.total.toLocaleString('en-US') + (c.total === 1 ? ' contribution' : ' contributions') + ' in ' + (c.year || 'the last year');
  const percent = (part) => (part.share && part.share < 0.01 ? '<1%' : Math.round(part.share * 100) + '%');

  return { calendar, overview, calendarText, percent, KINDS };
});

/* ---- js/core/profile.js ---- */
/** Profile: the small, site-independent model behind a card, and the sums and words made from it. Pure. */
JB.module('pg.handleCard.profile', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { calendarText, percent } = JB.require('pg.handleCard.year');
  const DAY = 864e5, MONTH = 30, YEAR = 365;

  /** 950 -> "950", 1234 -> "1.2k", 240123 -> "240k" */
  function compact(n) {
    for (const [size, unit] of [[1e6, 'M'], [1e3, 'k']]) {
      if (n >= size * 0.9995) { const v = n / size; return (v < 99.95 ? String(Math.max(1, Math.floor(v * 10) / 10)) : String(Math.round(v))) + unit; }
    }
    return String(n);
  }

  const tidy = (text) => String(text == null ? '' : text).replace(/\s+/g, ' ').trim();

  /** HTML from a site as one tidy line of plain text. */
  const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  function plain(text) {
    return String(text == null ? '' : text).replace(/<\/?(p|a|br|b|i|em|strong|ul|ol|li|code|pre|div|span|h\d|hr|blockquote)\b[^>]*>/gi, ' ')
      .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (hex || dec ? String.fromCodePoint(Math.min(parseInt(hex || dec, hex ? 16 : 10), 0x10ffff)) : NAMED[name.toLowerCase()] || all))
      .replace(/\s+/g, ' ').replace(/ (?=[,.;:!?)])/g, '').trim();
  }

  const sum = (list, key) => list.reduce((s, x) => s + (Number(x[key]) || 0), 0);

  /** Shares of a whole from [name, amount] pairs: the top three, then the rest together. */
  function shares(pairs) {
    const list = pairs.filter(([name, n]) => name && n > 0).sort((a, b) => b[1] - a[1]), total = list.reduce((s, x) => s + x[1], 0);
    const top = list.slice(0, 3).map(([name, n]) => ({ name, share: n / total }));
    const rest = list.slice(3).reduce((s, x) => s + x[1], 0);
    return rest ? top.concat({ name: 'Other', share: rest / total }) : top;
  }
  function tally(names) {
    const count = new Map();
    names.forEach((name) => { if (name) count.set(name, (count.get(name) || 0) + 1); });
    return shares([...count]);
  }

  /**
   * Moments (in ms) counted into equal steps, oldest first. `full`: the site returned as many as it does in one
   * answer, so there may be more; the bezel then covers the time those span instead of all `days`.
   */
  function activity(times, now, { unit, days = MONTH, full = false }) {
    const known = times.filter((t) => t <= now && t > now - days * DAY);
    const span = full && known.length === times.length ? Math.max(now - Math.min(...known, now), 36e5) : days * DAY;
    const steps = new Array(O.columns).fill(0);
    known.forEach((t) => { steps[Math.max(0, O.columns - 1 - Math.floor((now - t) / span * O.columns))]++; });
    return { steps, unit, total: known.length, capped: span < days * DAY, days: Math.max(1, Math.round(span / DAY)) };
  }

  const count = (s) => compact(s.n) + (s.partial ? '+' : '');
  const label = (s) => (s.n === 1 && !s.partial ? s.one : s.many);
  const units = (a) => a.unit + (a.total === 1 && !a.capped ? '' : 's');
  const period = (a, short) => (a.days === YEAR ? (short ? '1 year' : '12 months') : a.days === 1 ? '1 day' : a.days + ' days');

  function activityText(a) {
    if (!a) return 'Recent activity is not available';
    if (!a.total) return 'No public activity in the last ' + period(a);
    if (a.capped) return 'Last ' + a.total + ' public ' + units(a) + ', over ' + period(a);
    return compact(a.total) + ' public ' + units(a) + ' in the last ' + period(a);
  }

  /** Plain text for chats and posts; also what a screen reader hears for the card. */
  function summary(m, site, show) {
    const on = (id) => !show || show.includes(id), here = (id) => on(id) && m[id] && !(m.waiting || []).includes(id);
    const lines = [(m.name === m.login ? m.login : m.name + ' (@' + m.login + ')') + ' on ' + site.name + (m.since ? ' since ' + m.since : '')];
    if (on('bio') && m.bio) lines.push(m.bio);
    if (on('stats')) lines.push(m.stats.map((s) => count(s) + ' ' + label(s).toLowerCase()).join(', '));
    if (on('languages') && m.mix.length) lines.push(site.labels.mix + ': ' + m.mix.map((l) => l.name + ' ' + Math.round(l.share * 100) + '%').join(', '));
    if (on('repos') && m.top.length) lines.push(site.labels.top + ': ' + m.top.map((r) => r.name).join(', '));
    if (here('calendar')) lines.push(calendarText(m.calendar));
    if (here('overview')) lines.push('Activity overview: ' + m.overview.slice().sort((a, b) => b.share - a.share).map((k) => k.name + ' ' + percent(k)).join(', '));
    if (on('activity')) lines.push(activityText(m.activity));
    return lines.join('\n');
  }

  return { compact, tidy, plain, sum, shares, tally, activity, count, label, units, period, activityText, summary, YEAR };
});

/* ---- js/core/sites/site.js ---- */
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

/* ---- js/core/sites/github.js ---- */
/**
 * GitHub: the user, up to 100 of their repositories and up to 100 public events.
 * The calendar and the activity overview of a profile are public, but GitHub does not let other pages read them. Two free
 * services pass them on: github-contributions-api (the calendar) and Jina Reader (the overview, straight from the profile).
 */
JB.module('pg.handleCard.sites.GitHub', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum } = JB.require('pg.handleCard.profile');
  const { calendar, overview } = JB.require('pg.handleCard.year');
  const API = 'https://api.github.com/users/', CALENDAR = 'https://github-contributions-api.jogruber.de/v4/', READER = 'https://r.jina.ai/https://github.com/users/';
  const ONLY = { 'x-respond-with': 'html', 'x-target-selector': '[data-percentages]' }; // the one element that is needed

  class GitHub extends Site {
    constructor() {
      super({ id: 'github', name: 'GitHub', icon: 'fa-brands fa-github', home: 'github.com/', extras: ['calendar', 'overview'], years: true, valid: /^[a-z\d][a-z\d_-]{0,38}$/i, rule: 'Usernames use letters, numbers and hyphens, up to 39 characters.',
        labels: { mix: 'Languages', top: 'Top repositories', none: 'No public repositories yet' },
        limit: 'hourly limit', why: 'Without a sign-in, GitHub allows 60 requests an hour from one network, enough for about 20 new cards.' });
    }

    problem(status, header) {
      const wait = Number(header('retry-after')), reset = Number(header('x-ratelimit-reset'));
      if (status === 429 || (status === 403 && (wait || header('x-ratelimit-remaining') === '0'))) return { kind: 'rate-limit', wait: wait || 60, until: wait ? 0 : reset * 1000 };
      return super.problem(status, header);
    }

    async card(handle, api) {
      const id = API + encodeURIComponent(handle);
      const user = await api.json(id); // first and alone: an unknown name costs one request, not three
      const [repos, events] = await Promise.all([
        user.public_repos ? api.json(id + '/repos?per_page=100&sort=pushed') : [],
        api.maybe(id + '/events/public?per_page=100'), // the card is still true without it
      ]);
      return this.shape(user, repos, events, api.now());
    }

    /** As on the profile, private work included when its owner shows that. An owner can also turn the overview off. */
    year(handle, year, api) {
      const who = encodeURIComponent(handle);
      return {
        calendar: api.extra(CALENDAR + who + '?y=' + (year || 'last')).then((r) => {
          const all = r && r.status === 200 && JSON.parse(r.text);
          return all ? calendar(all.contributions.map((d) => ({ at: Date.parse(d.date), n: d.count, level: d.level })), api.now(), { year, total: all.total[year || 'lastYear'] }) : undefined;
        }).catch(api.missing),
        overview: api.extra(READER + who + '/contributions' + (year ? '?from=' + year + '-01-01&to=' + year + '-12-31' : ''), ONLY).then((r) => {
          if (r && r.status === 422) return null; // the profile has no such element
          const found = r && r.status === 200 && /data-percentages="([^"]+)"/.exec(r.text);
          return found ? overview(JSON.parse(found[1].replace(/&quot;/g, '"'))) : undefined;
        }).catch(api.missing),
      };
    }

    shape(user, repos, events, now) {
      const own = repos.filter((r) => !r.fork), partial = user.public_repos > repos.length; // only the 100 most recently updated are read
      const ranked = own.slice().sort((a, b) => b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
      const avatar = user.avatar_url ? user.avatar_url + (user.avatar_url.includes('?') ? '&' : '?') + 's=288' : '';
      return this.model({
        login: user.login, name: user.name, bio: user.bio, place: user.location, website: user.blog, avatar,
        since: new Date(user.created_at).getUTCFullYear(),
        stats: [{ n: user.followers, one: 'Follower', many: 'Followers' }, { n: user.public_repos, one: 'Repo', many: 'Repos' }, { n: sum(own, 'stargazers_count'), one: 'Star', many: 'Stars', partial }],
        note: partial ? 'Stars are counted from the 100 most recently updated repositories.' : '',
        mix: tally(own.map((r) => r.language)),
        top: ranked.slice(0, 3).map((r) => ({ name: r.name, score: r.stargazers_count, note: r.language || '' })),
        activity: events && activity(events.map((e) => Date.parse(e.created_at)), now, { unit: 'event', full: events.length >= 100 }),
      });
    }
  }
  return GitHub;
});

/* ---- js/core/sites/gitlab.js ---- */
/** GitLab: public projects by stars, the languages of the five most starred, and up to 100 events. */
JB.module('pg.handleCard.sites.GitLab', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, shares, sum } = JB.require('pg.handleCard.profile');
  const API = 'https://gitlab.com/api/v4/';

  class GitLab extends Site {
    constructor() {
      super({ id: 'gitlab', name: 'GitLab', icon: 'fa-brands fa-gitlab', home: 'gitlab.com/', valid: /^[a-z\d_][\w.-]{0,60}$/i, rule: 'Usernames use letters, numbers, dots, hyphens and underscores.',
        labels: { mix: 'Languages', top: 'Top projects', none: 'No public projects yet' }, pictures: false });
    }

    async card(handle, api) {
      const [user] = await api.json(API + 'users?username=' + encodeURIComponent(handle));
      if (!user) api.fail('not-found');
      const [projects, events] = await Promise.all([api.page(API + 'users/' + user.id + '/projects?per_page=100&order_by=star_count'), api.maybe(API + 'users/' + user.id + '/events?per_page=100')]);
      const own = projects.body.filter((p) => !p.forked_from_project), total = Number(projects.header('x-total')) || projects.body.length;
      const languages = await Promise.all(own.slice(0, 5).map((p) => api.maybe(API + 'projects/' + p.id + '/languages')));
      const parts = new Map();
      languages.forEach((l) => Object.entries(l || {}).forEach(([name, percent]) => parts.set(name, (parts.get(name) || 0) + percent)));
      return this.model({
        login: user.username, name: user.name,
        stats: [{ n: total, one: 'Project', many: 'Projects' }, { n: sum(own, 'star_count'), one: 'Star', many: 'Stars', partial: total > projects.body.length }, { n: sum(own, 'forks_count'), one: 'Fork', many: 'Forks', partial: total > projects.body.length }],
        mix: shares([...parts]),
        top: own.slice(0, 3).map((p) => ({ name: p.name, score: p.star_count })),
        activity: events && activity(events.map((e) => Date.parse(e.created_at)), api.now(), { unit: 'event', full: events.length >= 99 }), // sometimes one short of a page
      });
    }
  }
  return GitLab;
});

/* ---- js/core/sites/codeberg.js ---- */
/** Codeberg: the user, up to 50 repositories and the contribution calendar. */
JB.module('pg.handleCard.sites.Codeberg', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum } = JB.require('pg.handleCard.profile');
  const { calendar } = JB.require('pg.handleCard.year');
  const API = 'https://codeberg.org/api/v1/users/';

  class Codeberg extends Site {
    constructor() {
      super({ id: 'codeberg', name: 'Codeberg', icon: 'fa-solid fa-mountain', home: 'codeberg.org/', valid: /^[a-z\d_][\w.-]{0,39}$/i, rule: 'Usernames use letters, numbers, dots, hyphens and underscores, up to 40 characters.',
        labels: { mix: 'Languages', top: 'Top repositories', none: 'No public repositories yet' }, pictures: false, extras: ['calendar'] });
    }

    async card(handle, api) {
      const id = API + encodeURIComponent(handle), user = await api.json(id);
      const [repos, days] = await Promise.all([api.page(id + '/repos?limit=50'), api.maybe(id + '/heatmap')]);
      const own = repos.body.filter((r) => !r.fork), total = Number(repos.header('x-total-count')) || repos.body.length;
      return this.model({
        login: user.login, name: user.full_name, bio: user.description, place: user.location, website: user.website, since: new Date(user.created).getUTCFullYear(),
        stats: [{ n: user.followers_count, one: 'Follower', many: 'Followers' }, { n: total, one: 'Repo', many: 'Repos' }, { n: sum(own, 'stars_count'), one: 'Star', many: 'Stars', partial: total > repos.body.length }],
        mix: tally(own.map((r) => r.language)),
        top: own.sort((a, b) => b.stars_count - a.stars_count).slice(0, 3).map((r) => ({ name: r.name, score: r.stars_count, note: r.language })),
        activity: days && activity(days.flatMap((d) => new Array(d.contributions).fill(d.timestamp * 1000)), api.now(), { unit: 'contribution' }),
        calendar: days && calendar(days.map((d) => ({ at: d.timestamp * 1000, n: d.contributions })), api.now()),
      });
    }
  }
  return Codeberg;
});

/* ---- js/core/sites/dev.js ---- */
/** DEV: the profile and up to 100 articles. */
JB.module('pg.handleCard.sites.Dev', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum, tidy, YEAR } = JB.require('pg.handleCard.profile');
  const API = 'https://dev.to/api/';

  class Dev extends Site {
    constructor() {
      super({ id: 'dev', name: 'DEV', icon: 'fa-brands fa-dev', home: 'dev.to/', valid: /^\w{1,30}$/, rule: 'Usernames use letters, numbers and underscores, up to 30 characters.', mark: 'heart',
        labels: { mix: 'Topics', top: 'Top articles', none: 'No articles yet' } });
    }

    async card(handle, api) {
      const id = encodeURIComponent(handle.toLowerCase());
      const user = await api.json(API + 'users/by_username?url=' + id);
      const posts = await api.json(API + 'articles?per_page=100&username=' + id), partial = posts.length >= 100;
      return this.model({
        login: user.username, name: user.name, bio: user.summary, place: user.location, website: user.website_url, avatar: user.profile_image,
        since: Number((/\d{4}/.exec(user.joined_at) || [])[0]) || null,
        stats: [{ n: posts.length, one: 'Article', many: 'Articles', partial }, { n: sum(posts, 'public_reactions_count'), one: 'Reaction', many: 'Reactions', partial }, { n: sum(posts, 'comments_count'), one: 'Comment', many: 'Comments', partial }],
        mix: tally(posts.flatMap((p) => p.tag_list)),
        top: posts.slice().sort((a, b) => b.public_reactions_count - a.public_reactions_count).slice(0, 3).map((p) => ({ name: tidy(p.title), score: p.public_reactions_count })),
        activity: activity(posts.map((p) => Date.parse(p.published_at)), api.now(), { unit: 'article', days: YEAR, full: partial }),
      });
    }
  }
  return Dev;
});

/* ---- js/core/sites/stack-overflow.js ---- */
/** Stack Overflow: names are not unique there, so a name finds the member with the most reputation and the link keeps the number. */
JB.module('pg.handleCard.sites.StackOverflow', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, shares, plain, YEAR } = JB.require('pg.handleCard.profile');
  const API = 'https://api.stackexchange.com/2.3/users';
  const FIELDS = 'site=stackoverflow&filter=!)DlgOcSCFDnpn(pZf0LMaXEoOfqfeiy8hhg87ucPRCBuhV'; // a saved list of just the fields used here

  class StackOverflow extends Site {
    constructor() {
      super({ id: 'stackoverflow', name: 'Stack Overflow', icon: 'fa-brands fa-stack-overflow', home: 'stackoverflow.com/users/', valid: /^[^<>/\\?#&%]{1,40}$/, rule: 'Enter a display name, a user number or the address of the profile.', hint: 'name or number', mark: 'up',
        labels: { mix: 'Top tags', top: 'Top answers', none: 'No answers yet' },
        limit: 'daily limit', why: 'Without a sign-in, Stack Overflow allows 300 requests a day from one network, enough for about 75 new cards.' });
    }

    problem(status, header, body) {
      if (body && body.error_id === 502) return { kind: 'rate-limit', wait: Number((/(\d+) seconds/.exec(body.error_message) || [])[1]) || 3600 };
      return status === 400 ? { kind: 'not-found' } : super.problem(status, header);
    }

    async card(handle, api) {
      const found = await api.json(/^\d+$/.test(handle) ? API + '/' + handle + '?' + FIELDS : API + '?pagesize=1&order=desc&sort=reputation&inname=' + encodeURIComponent(handle) + '&' + FIELDS);
      const user = found.items[0];
      if (!user) api.fail('not-found');
      const ask = (what) => api.maybe(API + '/' + user.user_id + '/' + what + '&order=desc&' + FIELDS);
      const [answers, tags, posts] = await Promise.all([ask('answers?sort=votes&pagesize=3'), ask('tags?sort=popular&pagesize=10'), ask('posts?sort=creation&pagesize=100')]);
      return this.model({
        handle: String(user.user_id), login: plain(user.display_name), bio: plain(user.about_me), place: plain(user.location), website: user.website_url, avatar: user.profile_image, since: new Date(user.creation_date * 1000).getUTCFullYear(),
        stats: [{ n: user.reputation, one: 'Reputation', many: 'Reputation' }, { n: user.answer_count, one: 'Answer', many: 'Answers' }, { n: user.badge_counts.gold, one: 'Gold badge', many: 'Gold badges' }],
        mix: tags ? shares(tags.items.map((t) => [t.name, t.count])) : [],
        top: answers ? answers.items.map((a) => ({ name: plain(a.title), score: a.score })) : [],
        activity: posts && activity(posts.items.map((p) => p.creation_date * 1000), api.now(), { unit: 'post', days: YEAR, full: posts.has_more }),
      });
    }
  }
  return StackOverflow;
});

/* ---- js/core/sites/hugging-face.js ---- */
/** Hugging Face: the profile, and the models, datasets and spaces it published. */
JB.module('pg.handleCard.sites.HuggingFace', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, shares, sum, YEAR } = JB.require('pg.handleCard.profile');
  const API = 'https://huggingface.co/api/';
  const KINDS = [['Models', 'models', 'numModels'], ['Datasets', 'datasets', 'numDatasets'], ['Spaces', 'spaces', 'numSpaces']];

  class HuggingFace extends Site {
    constructor() {
      super({ id: 'huggingface', name: 'Hugging Face', icon: 'fa-solid fa-face-smile', home: 'huggingface.co/', valid: /^[a-z\d][\w.-]{0,95}$/i, rule: 'Usernames use letters, numbers, dots, hyphens and underscores.', mark: 'heart',
        labels: { mix: 'Published', top: 'Most liked', none: 'Nothing published yet' } });
    }

    async card(handle, api) {
      const id = encodeURIComponent(handle), user = await api.json(API + 'users/' + id + '/overview');
      const lists = await Promise.all(KINDS.map(([, path, count]) => (user[count] ? api.json(API + path + '?limit=500&sort=likes&direction=-1&author=' + id) : [])));
      const all = lists.flat(), total = KINDS.reduce((s, [, , count]) => s + (user[count] || 0), 0);
      return this.model({
        login: user.user, name: user.fullname, bio: user.details, avatar: user.avatarUrl, since: user.createdAt ? new Date(user.createdAt).getUTCFullYear() : null,
        stats: [{ n: user.numFollowers || 0, one: 'Follower', many: 'Followers' }, { n: total, one: 'Repo', many: 'Repos' }, { n: sum(all, 'likes'), one: 'Like', many: 'Likes', partial: lists.some((l) => l.length >= 500) }],
        mix: shares(KINDS.map(([name, , count]) => [name, user[count] || 0])),
        top: all.slice().sort((a, b) => b.likes - a.likes).slice(0, 3).map((r) => ({ name: r.id.split('/').pop(), score: r.likes })),
        activity: activity(all.map((r) => Date.parse(r.createdAt)), api.now(), { unit: 'release', days: YEAR }),
      });
    }
  }
  return HuggingFace;
});

/* ---- js/core/sites/bluesky.js ---- */
/** Bluesky: the profile and the last 100 posts, replies and reposts. */
JB.module('pg.handleCard.sites.Bluesky', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum, tidy } = JB.require('pg.handleCard.profile');
  const API = 'https://public.api.bsky.app/xrpc/app.bsky.';

  class Bluesky extends Site {
    constructor() {
      super({ id: 'bluesky', name: 'Bluesky', icon: 'fa-solid fa-cloud', home: 'bsky.app/profile/', valid: /^([a-z\d][a-z\d-]*\.)+[a-z][a-z\d-]*$/i, rule: 'Handles look like name.bsky.social, or a domain of your own.', hint: 'name.bsky.social', mark: 'heart',
        labels: { mix: 'Last 100 posts', top: 'Most liked lately', none: 'No posts yet' } });
    }

    /** "name" is short for name.bsky.social. */
    bare(text) { const name = super.bare(text); return /^[a-z\d-]{3,18}$/i.test(name) ? name + '.bsky.social' : name; }
    problem(status, header, body) { return status === 400 && /not found|resolve handle|invalid/i.test(body && body.message) ? { kind: 'not-found' } : super.problem(status, header); }

    /** The image server refuses other sites; the member's own data server does not. */
    async picture(user, api) {
      const file = (user.avatar || '').split('/').pop().split('@')[0];
      if (!file || !user.did.startsWith('did:plc:')) return '';
      const doc = await api.maybe('https://plc.directory/' + user.did);
      const server = doc && (doc.service || []).find((s) => s.id === '#atproto_pds');
      return server ? server.serviceEndpoint + '/xrpc/com.atproto.sync.getBlob?did=' + user.did + '&cid=' + file : '';
    }

    async card(handle, api) {
      const id = encodeURIComponent(handle), user = await api.json(API + 'actor.getProfile?actor=' + id);
      if ((user.labels || []).some((l) => l.val === '!no-unauthenticated')) api.fail('private');
      const [feed, avatar] = await Promise.all([api.maybe(API + 'feed.getAuthorFeed?limit=100&filter=posts_with_replies&actor=' + id), this.picture(user, api)]);
      const list = feed ? feed.feed : [], own = list.filter((x) => !x.reason).map((x) => x.post);
      return this.model({
        login: user.handle, name: user.displayName, bio: user.description, avatar, since: user.createdAt ? new Date(user.createdAt).getUTCFullYear() : null,
        stats: [{ n: user.followersCount || 0, one: 'Follower', many: 'Followers' }, { n: user.postsCount || 0, one: 'Post', many: 'Posts' }, { n: sum(own, 'likeCount'), one: 'Like', many: 'Likes', partial: (user.postsCount || 0) > own.length }],
        note: (user.postsCount || 0) > own.length ? 'Likes are counted from the last 100 posts, replies and reposts.' : '',
        mix: tally(list.map((x) => (x.reason ? 'Reposts' : x.post.record.reply ? 'Replies' : 'Own posts'))),
        top: own.slice().sort((a, b) => b.likeCount - a.likeCount).slice(0, 3).map((p) => ({ name: tidy(p.record.text) || 'A post without words', score: p.likeCount })),
        activity: feed && activity(list.map((x) => Date.parse(x.reason ? x.reason.indexedAt : x.post.record.createdAt)), api.now(), { unit: 'post', full: list.length >= 100 }),
      });
    }
  }
  return Bluesky;
});

/* ---- js/core/sites/hacker-news.js ---- */
/** Hacker News: the member, their best 100 stories and their last 100 stories and comments. */
JB.module('pg.handleCard.sites.HackerNews', (JB) => {
  const Site = JB.require('pg.handleCard.sites.Site');
  const { activity, tally, sum, plain } = JB.require('pg.handleCard.profile');
  const SEARCH = 'https://hn.algolia.com/api/v1/', SLIM = '&hitsPerPage=100&attributesToHighlight=none&attributesToRetrieve=title,points,url,created_at_i';

  class HackerNews extends Site {
    constructor() {
      super({ id: 'hackernews', name: 'Hacker News', icon: 'fa-brands fa-hacker-news', home: 'news.ycombinator.com/user?id=', valid: /^[\w-]{2,15}$/, rule: 'Usernames use letters, numbers, hyphens and underscores, 2 to 15 characters.', mark: 'up', caseful: true, pictures: 'none',
        labels: { mix: 'Sites shared', top: 'Top stories', none: 'No stories yet' } });
    }

    async card(handle, api) {
      const user = await api.json('https://hacker-news.firebaseio.com/v0/user/' + encodeURIComponent(handle) + '.json');
      if (!user) api.fail('not-found');
      const [best, latest] = await Promise.all([api.json(SEARCH + 'search?tags=story,author_' + handle + SLIM), api.maybe(SEARCH + 'search_by_date?tags=(story,comment),author_' + handle + SLIM)]);
      const stories = best.hits.slice().sort((a, b) => b.points - a.points);
      const place = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
      return this.model({
        login: user.id, bio: plain(user.about), since: new Date(user.created * 1000).getUTCFullYear(),
        stats: [{ n: user.karma, one: 'Karma', many: 'Karma' }, { n: best.nbHits, one: 'Story', many: 'Stories' }, { n: sum(stories, 'points'), one: 'Point', many: 'Points', partial: best.nbHits > stories.length }],
        mix: tally(stories.map((s) => place(s.url))),
        top: stories.slice(0, 3).map((s) => ({ name: s.title, score: s.points })),
        activity: latest && activity(latest.hits.map((h) => h.created_at_i * 1000), api.now(), { unit: 'post', full: latest.nbHits > 100 }),
      });
    }
  }
  return HackerNews;
});

/* ---- js/core/sites.js ---- */
/** Every site a card can come from, in the order of the menu. GitHub is the default and stays out of links. */
JB.module('pg.handleCard.siteList', (JB) => {
  const { GitHub, GitLab, Codeberg, Dev, StackOverflow, HuggingFace, Bluesky, HackerNews } = JB.pg.handleCard.sites;
  const all = [GitHub, GitLab, Codeberg, Dev, StackOverflow, HuggingFace, Bluesky, HackerNews].map((Kind) => new Kind());
  const byId = (id) => all.find((s) => s.id === id) || all[0];
  /** The site a pasted address belongs to, or null. */
  const owner = (text) => all.find((s) => s.path(text) !== null) || null;
  return { all, byId, owner };
});

/* ---- js/core/link.js ---- */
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

/* ---- js/core/client.js ---- */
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

/* ---- js/core/patterns/kit.js ---- */
/**
 * Shared by the patterns: repeatable random numbers and path data. Lengths are in seal units, 200 to the rim.
 * A pattern is a function (roll, from, to, density) that returns strokes { d, o: opacity, w: width }:
 *   roll      random numbers that are always the same for the same username
 *   from, to  the radii to stay between
 *   density   1 on the card, less for the small preview
 */
JB.module('pg.handleCard.patterns.kit', () => {
  const TAU = Math.PI * 2;

  /** Repeatable random numbers from a name (FNV-1a into mulberry32). */
  function dice(name) {
    let h = 2166136261;
    for (const c of name.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (roll, list) => list[Math.floor(roll() * list.length)];

  const xy = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
  const polar = (r, th) => xy(r * Math.cos(th), r * Math.sin(th));
  const line = (points) => 'M' + points.join('L');
  /** A round dot: a stroke of no length, as wide as the dot. */
  const dot = (r, th) => 'M' + polar(r, th) + 'h.01';
  function arc(r, from, sweep) {
    const steps = Math.max(2, Math.ceil(Math.abs(sweep) / 0.05));
    return line(Array.from({ length: steps + 1 }, (_, i) => polar(r, from + (sweep * i) / steps)));
  }

  return { TAU, dice, pick, xy, polar, line, dot, arc };
});

/* ---- js/core/patterns/banknote.js ---- */
/** Banknote: closed waves woven through each other, calm at both edges and busiest between them. */
JB.module('pg.handleCard.patterns.banknote', (JB) => {
  const { TAU, pick, polar, line } = JB.require('pg.handleCard.patterns.kit');
  const POINTS = 220;

  return (roll, from, to, density) => {
    const petals = pick(roll, [5, 6, 7, 8, 9, 10, 12]), inner = pick(roll, [11, 13, 14, 16, 17, 19, 21]);
    const twist = pick(roll, [-1, 1]) * (0.35 + roll() * 0.5), counter = 0.3 + roll() * 0.8, depth = 0.15 + roll() * 0.07, turn = roll() * TAU;
    const rings = Math.max(8, Math.round(40 * density)), band = to - from;
    return Array.from({ length: rings }, (_, k) => {
      const t = k / (rings - 1), a = band * depth * Math.sin(Math.PI * t), b = a * 0.42;
      const points = Array.from({ length: POINTS }, (__, i) => {
        const th = (i / POINTS) * TAU;
        return polar(from + band * t + a * Math.sin(petals * th + turn + t * twist * TAU) + b * Math.sin(inner * th - t * counter * TAU), th);
      });
      return { d: line(points) + 'Z', o: 0.42 + 0.5 * Math.abs(Math.sin(k * 0.55)) };
    });
  };
});

/* ---- js/core/patterns/knot.js ---- */
/** Knot: one endless ribbon wound around the portrait, passing over and under itself. */
JB.module('pg.handleCard.patterns.knot', (JB) => {
  const { TAU, pick, polar, line } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const [laps, waves] = density < 1 ? [2, 7] : pick(roll, [[3, 7], [3, 8], [3, 10], [3, 11], [4, 9], [4, 11], [4, 13], [5, 11], [5, 12], [5, 13]]), turn = roll() * TAU;
    const half = density < 1 ? 13 : 30 / laps + 1.5, lines = density < 1 ? 3 : Math.round(half * 0.85), mid = (from + to) / 2, reach = (to - from) / 2 - half, steps = laps * 420;
    const phase = (th) => (waves * th) / laps, middle = (th) => mid + reach * Math.cos(phase(th));
    /** Is the ribbon at `th`, `r` under another lap? */
    function under(th, r) {
      const height = Math.sin(phase(th));
      for (let lap = 1; lap < laps; lap++) {
        const other = th + lap * TAU, slope = (reach * waves * Math.sin(phase(other))) / laps / r;
        if (Math.sin(phase(other)) > height && Math.abs(middle(other) - r) < (half + 2.6) * Math.hypot(1, slope)) return true;
      }
      return false;
    }
    return Array.from({ length: lines }, (_, k) => {
      const off = -half + (2 * half * k) / (lines - 1), edge = k === 0 || k === lines - 1;
      const runs = [[]];
      for (let i = 0; i <= steps; i++) {
        const th = (i / steps) * laps * TAU, slope = (-reach * waves * Math.sin(phase(th))) / laps / middle(th), k2 = Math.hypot(1, slope);
        const r = middle(th) + off / k2, at = th - (off * slope) / k2 / middle(th); // offset at right angles to the ribbon
        if (under(at, r)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(polar(r, at + turn));
      }
      return { d: runs.filter((p) => p.length > 1).map(line).join(''), o: edge ? 1 : 0.35 + 0.45 * Math.sin((Math.PI * k) / (lines - 1)), w: edge ? 1.6 : 0.8 };
    });
  };
});

/* ---- js/core/patterns/strings.js ---- */
/** Strings: straight threads from each pin on the rim to the pin some multiple further round. The curves are an illusion. */
JB.module('pg.handleCard.patterns.strings', (JB) => {
  const { TAU, pick, xy, line } = JB.require('pg.handleCard.patterns.kit');

  /** The parts of a thread outside the portrait. */
  function thread(a, b, to, from) {
    const p = [to * Math.cos(a), to * Math.sin(a)], q = [to * Math.cos(b), to * Math.sin(b)], half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    if (half < 1) return '';
    const near = Math.sqrt(Math.max(0, to * to - half * half)), at = (t) => xy(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
    if (near >= from) return line([at(0), at(1)]);
    const gap = Math.sqrt(from * from - near * near) / (half * 2);
    return line([at(0), at(0.5 - gap)]) + line([at(0.5 + gap), at(1)]);
  }

  return (roll, from, to, density) => {
    const times = pick(roll, [4, 5, 6, 7, 8, 9, 10, 11, 13]), turn = roll() * TAU, pins = (times - 1) * Math.round((density < 1 ? 60 : 300) / (times - 1));
    const marks = Array.from({ length: 6 }, () => ({ d: '', o: 0, w: 0.8 })); // threads share a path by brightness
    for (let i = 0; i < pins; i++) {
      const a = (i / pins) * TAU, m = marks[Math.floor((i * 6 * (times - 1)) / pins) % 6];
      m.d += thread(a + turn, a * times + turn, to, from);
    }
    return marks.filter((m) => m.d).map((m, i) => ({ ...m, o: 0.45 + 0.5 * Math.sin((Math.PI * (i + 0.5)) / 6) }));
  };
});

/* ---- js/core/patterns/sunflower.js ---- */
/** Sunflower: seeds a golden angle apart, swelling and shrinking in waves. */
JB.module('pg.handleCard.patterns.sunflower', (JB) => {
  const { TAU, pick, dot } = JB.require('pg.handleCard.patterns.kit');
  const GOLDEN = Math.PI * (3 - Math.sqrt(5)), SIZES = 8;

  return (roll, from, to, density) => {
    const petals = pick(roll, [3, 4, 5, 6, 7, 8]), twist = pick(roll, [-1, 1]) * (1.5 + roll() * 3.5), beat = roll() * TAU, turn = roll() * TAU;
    const n = Math.round(780 * density), big = density < 1 ? 13 : 6.4, sizes = Array.from({ length: SIZES }, () => '');
    for (let i = 0; i < n; i++) {
      const share = (i + 0.5) / n, r = Math.sqrt((from + big / 2) ** 2 + ((to - big / 2) ** 2 - (from + big / 2) ** 2) * share), th = i * GOLDEN + turn;
      const wave = 0.5 + 0.5 * Math.sin(petals * th + ((r - from) / (to - from)) * twist + beat);
      sizes[Math.min(SIZES - 1, Math.floor(wave * SIZES))] += dot(r, th);
    }
    return sizes.map((d, i) => ({ d, o: 0.45 + (0.55 * i) / (SIZES - 1), w: big * (0.2 + (0.8 * i) / (SIZES - 1)) })).filter((m) => m.d);
  };
});

/* ---- js/core/patterns/contour.js ---- */
/** Contour: the height lines of an invented landscape, every fourth one heavier, as on a hiking map. */
JB.module('pg.handleCard.patterns.contour', (JB) => {
  const { TAU, polar, line } = JB.require('pg.handleCard.patterns.kit');

  /** Heights on a round grid: a few long waves in random directions. */
  function landscape(roll, from, to, rows, cols) {
    const waves = Array.from({ length: 5 }, (_, i) => { const dir = roll() * TAU, k = TAU / (210 + roll() * 130) * (i < 3 ? 1 : 1.9); return [Math.cos(dir) * k, Math.sin(dir) * k, roll() * TAU, i < 3 ? 1 : 0.4]; });
    return Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols }, (__, i) => {
      const r = from + ((to - from) * j) / rows, x = r * Math.cos((i / cols) * TAU), y = r * Math.sin((i / cols) * TAU);
      return waves.reduce((s, [a, b, p, w]) => s + w * Math.sin(a * x + b * y + p), 0);
    }));
  }

  /** Marching squares at one height. Every crossed grid edge is a knot, linked to the next knot on its line. */
  function level(grid, h, at) {
    const cols = grid[0].length, links = new Map(), spot = new Map();
    const knot = (id, r, c, u, v) => { spot.set(id, at(r + u, c + v)); if (!links.has(id)) links.set(id, []); return id; };
    const share = (a, b) => (h - a) / (b - a);
    for (let r = 0; r < grid.length - 1; r++) for (let c = 0; c < cols; c++) {
      const e = (c + 1) % cols, q = [grid[r][c], grid[r][e], grid[r + 1][e], grid[r + 1][c]], over = q.map((v) => v > h), cut = [];
      if (over[0] !== over[1]) cut.push(knot(2 * (r * cols + c), r, c, 0, share(q[0], q[1])));
      if (over[1] !== over[2]) cut.push(knot(2 * (r * cols + e) + 1, r, c + 1, share(q[1], q[2]), 0));
      if (over[3] !== over[2]) cut.push(knot(2 * ((r + 1) * cols + c), r + 1, c, 0, share(q[3], q[2])));
      if (over[0] !== over[3]) cut.push(knot(2 * (r * cols + c) + 1, r, c, share(q[0], q[3]), 0));
      for (let i = 0; i < cut.length; i += 2) { links.get(cut[i]).push(cut[i + 1]); links.get(cut[i + 1]).push(cut[i]); }
    }
    const lines = [], seen = new Set();
    const follow = (start) => {
      const path = [];
      for (let id = start; id !== undefined; id = links.get(id).find((x) => !seen.has(x))) { seen.add(id); path.push(spot.get(id)); }
      const closed = path.length > 2 && links.get(start).length === 2;
      if (path.length > 2) lines.push(line(path) + (closed ? 'Z' : ''));
    };
    for (const [id, next] of links) if (next.length === 1 && !seen.has(id)) follow(id); // lines that end at an edge first
    for (const id of links.keys()) if (!seen.has(id)) follow(id);
    return lines.join('');
  }

  return (roll, from, to, density) => {
    const rows = density < 1 ? 14 : 30, cols = density < 1 ? 80 : 180, grid = landscape(roll, from, to, rows, cols);
    const all = grid.flat(), low = Math.min(...all), high = Math.max(...all), levels = Math.max(5, Math.round(30 * density));
    const at = (r, c) => polar(from + ((to - from) * r) / rows, (c / cols) * TAU);
    return Array.from({ length: levels }, (_, i) => {
      const main = i % 4 === 1;
      return { d: level(grid, low + ((high - low) * (i + 0.6)) / levels, at), o: main ? 1 : 0.62, w: main ? 2 : 1 };
    }).filter((m) => m.d);
  };
});

/* ---- js/core/patterns/facet.js ---- */
/** Facet: a cut gem seen from above. Each face is shaded with parallel lines, closer together and brighter where the light falls. */
JB.module('pg.handleCard.patterns.facet', (JB) => {
  const { TAU, pick, xy, line } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const sides = density < 1 ? 7 : pick(roll, [7, 8, 9, 10, 11, 12]), turn = roll() * TAU, light = roll() * TAU, spin = 0.3 + roll() * 0.4;
    const inner = from / Math.cos(Math.PI / sides), cuts = density < 1 ? [0, 1] : [0, 0.24 + roll() * 0.12, 0.62 + roll() * 0.12, 1];
    const corner = (ring, i) => { const r = inner + (to - inner) * cuts[ring], th = turn + ((i + ring * spin) / sides) * TAU; return [r * Math.cos(th), r * Math.sin(th)]; };
    const between = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], put = (p) => xy(p[0], p[1]);
    const marks = [];
    let edges = '';
    /** Lines parallel to the side a-b, from there to the corner c. */
    function face(a, b, c) {
      const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, tall = Math.hypot((a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]);
      const glow = Math.min(1, Math.max(0, 0.45 + 0.3 * Math.cos(Math.atan2(y, x) * 2 - light) + (roll() - 0.5) * 1.1)), n = Math.max(3, Math.round((tall / (5 - glow * 3)) * (density < 1 ? 0.2 : 1)));
      let d = '';
      for (let i = 1; i < n; i++) d += line([put(between(a, c, i / n)), put(between(b, c, i / n))]);
      marks.push({ d, o: 0.22 + glow * 0.78, w: 0.7 + glow * 0.55 });
      edges += line([put(a), put(b), put(c)]) + 'Z';
    }
    for (let ring = 0; ring < cuts.length - 1; ring++) for (let i = 0; i < sides; i++) {
      face(corner(ring, i), corner(ring, i + 1), corner(ring + 1, i));
      face(corner(ring + 1, i), corner(ring + 1, i + 1), corner(ring, i + 1));
    }
    return marks.concat({ d: edges, o: 0.95, w: 1.3 });
  };
});

/* ---- js/core/patterns/circuit.js ---- */
/** Circuit: copper tracks that run outwards, step aside at an angle, never cross, and end in a pad. */
JB.module('pg.handleCard.patterns.circuit', (JB) => {
  const { TAU, pick, polar, line, dot } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const rows = density < 1 ? 5 : 15, cols = density < 1 ? 22 : 96, taken = new Set(), step = (to - from - 8) / (rows - 1);
    const spot = (r, c) => [from + 4 + r * step, (c / cols) * TAU], id = (r, c) => r + ':' + ((c % cols) + cols) % cols, free = (r, c) => r < rows && !taken.has(id(r, c));
    const tracks = [];
    const lean = Array.from({ length: 12 }, () => pick(roll, [-1, 1, 1, -1])); // neighbours step aside together
    const starts = [];
    for (let c = 0; c < cols; c++) starts.push([0, c]);
    for (let r = 1; r < rows - 2; r++) for (let c = 0; c < cols; c++) starts.push([r, c]);
    for (const [r0, c0] of starts) {
      if (!free(r0, c0) || (r0 && roll() < 0.3)) continue;
      const track = [[r0, c0]], life = 3 + Math.floor(roll() * rows * 1.5);
      let r = r0, c = c0;
      taken.add(id(r, c));
      while (track.length < life && r < rows - 1) {
        const side = lean[Math.floor((((c % cols) + cols) % cols) * 12 / cols)], aside = side && (r + 3) % 6 < 3 && free(r + 1, c + side) && !(taken.has(id(r, c + side)) && taken.has(id(r + 1, c)));
        if (aside) c += side; else if (!free(r + 1, c)) break;
        r++; taken.add(id(r, c)); track.push([r, c]);
      }
      if (track.length > 1) tracks.push(track); else taken.delete(id(r0, c0));
    }
    const tones = [0.55, 0.75, 0.95].map((o) => ({ d: '', o, w: 1.5 })), pads = { d: '', o: 1, w: density < 1 ? 13 : 4.8 };
    tracks.forEach((t) => { tones[Math.floor(roll() * 3)].d += line(t.map(([r, c]) => polar(...spot(r, c)))); pads.d += dot(...spot(...t[t.length - 1])); if (t[0][0]) pads.d += dot(...spot(...t[0])); });
    return tones.concat(pads).filter((m) => m.d);
  };
});

/* ---- js/core/patterns/orbit.js ---- */
/** Orbit: a small solar system. Rings with bright arcs, planets with moons, one belt of dust. */
JB.module('pg.handleCard.patterns.orbit', (JB) => {
  const { TAU, pick, polar, line, dot, arc } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const lanes = density < 1 ? 4 : pick(roll, [5, 6, 7]), step = (to - from) / lanes, belt = 1 + Math.floor(roll() * (lanes - 2)), marks = [];
    for (let k = 0; k < lanes; k++) {
      const r = from + step * (k + 0.5), turn = roll() * TAU;
      if (k === belt) {
        const dust = Math.round(r * 3 * density);
        for (const w of [1.1, 1.8, 2.8]) marks.push({ d: Array.from({ length: Math.round(dust / w) }, () => dot(r + (roll() + roll() - 1) * step * 0.44, roll() * TAU)).join(''), o: 0.9, w });
        continue;
      }
      marks.push({ d: arc(r, 0, TAU), o: 0.5 });
      const sweep = (1.1 + roll() * 2) * pick(roll, [-1, 1]), size = step * (0.42 + roll() * 0.42);
      for (let i = 0; i < 5; i++) marks.push({ d: arc(r, turn, sweep * (1 - i * 0.18)), o: 0.34, w: 1.2 + i * 0.6 }); // the trail fades behind the planet
      marks.push({ d: dot(r, turn), o: 1, w: size });
      if (density === 1 && roll() < 0.7) { // a halo, and a moon on it
        const cx = r * Math.cos(turn), cy = r * Math.sin(turn), h = size * 0.5 + 4, m = roll() * TAU;
        const around = (th) => (cx + h * Math.cos(th)).toFixed(1) + ' ' + (cy + h * Math.sin(th)).toFixed(1);
        marks.push({ d: line(Array.from({ length: 25 }, (_, i) => around((i / 24) * TAU))), o: 0.75, w: 0.9 }, { d: 'M' + around(m) + 'h.01', o: 1, w: 3.4 });
      }
      if (k % 2) { // a scale, like the ring of an instrument
        const ticks = Math.round(90 * density), tick = (_, i) => line([polar(r - 2.2, (i / ticks) * TAU), polar(r + 2.2, (i / ticks) * TAU)]);
        marks.push({ d: Array.from({ length: ticks }, tick).join(''), o: 0.45, w: 0.8 });
      }
    }
    return marks;
  };
});

/* ---- js/core/seal.js ---- */
/**
 * Seal: the engraved line-work around a portrait. Its pattern is chosen, its details come from the username,
 * so the same person always gets the same seal and different people get different ones. Pure.
 * Everything is measured in seal units, 200 from the centre to the rim, around (0, 0).
 */
JB.module('pg.handleCard.seal', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { patterns } = JB.pg.handleCard;
  const { dice, TAU, polar, line } = patterns.kit;
  const HAIR = 0.95; // width of a line that does not ask for its own
  const memo = new Map();

  function marks(name, id, from, to, density) {
    const key = [name.toLowerCase(), id, from, to].join();
    if (!memo.has(key)) {
      if (memo.size > 48) memo.clear();
      memo.set(key, patterns[O.pattern(id).id](dice(name), from, to, density));
    }
    return memo.get(key);
  }

  /** The seal between two radii: strokes { d, o: opacity, w: width }. */
  const engrave = (name, id, from, to) => marks(name, id, from, to, 1).map((m) => ({ d: m.d, o: m.o, w: m.w || HAIR }));
  /** The same seal with few, bold strokes, for the picker. */
  const preview = (name, id) => marks(name, id, 56, 188, 0.2).map((m) => ({ d: m.d, o: m.o, w: Math.max(5, m.w || 0) }));

  /** One mark per step, clockwise with the newest at twelve o'clock: { d, on }. */
  function bezel(steps, from, to) {
    const peak = Math.max(...steps, 1), n = steps.length, out = [];
    steps.forEach((v, i) => {
      const len = (to - from) * (v ? 0.28 + 0.72 * Math.sqrt(v / peak) : 0.12); // square root keeps quiet days visible
      for (const off of [-0.27, 0, 0.27]) { // three fine lines read as one engraved mark
        const th = ((i + 1 + off) / n) * TAU - Math.PI / 2;
        out.push({ d: line([polar(from, th), polar(from + len, th)]), on: v > 0 });
      }
    });
    return out;
  }

  return { engrave, preview, bezel };
});

/* ---- js/core/scene/kit.js ---- */
/** Shared by the parts of scene.js. */
JB.module('pg.handleCard.parts.SceneKit', () => {
  const TRACK = -0.045; // letter spacing of the headline, in em

  const fade = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

  return { TRACK, fade };
});

/* ---- js/core/scene/words.js ---- */
/** Fitting and setting text. */
JB.module('pg.handleCard.parts.SceneWords', (JB) => {
  const { fade, TRACK } = JB.require('pg.handleCard.parts.SceneKit');

  class CardSceneWords {
    constructor(m, opts, measure) { this.m = m; this.opts = opts; this.measure = measure; }

    on(id) { return this.shape.fits.includes(id) && this.opts.show.includes(id); }

    /* ---------- words ---------- */
    clip(text, size, weight, max) {
      if (this.measure(text, size, weight) <= max) return text;
      const chars = Array.from(text);
      while (chars.length && this.measure(chars.join('').trimEnd() + '…', size, weight) > max) chars.pop();
      return chars.join('').trimEnd() + '…';
    }

    wrap(text, size, weight, max, lines) {
      const out = []; let line = '';
      const words = text.split(' ');
      for (let i = 0; i < words.length; i++) {
        const next = line ? line + ' ' + words[i] : words[i];
        if (!line || this.measure(next, size, weight) <= max) { line = next; continue; }
        if (out.length === lines - 1) { line = [line].concat(words.slice(i)).join(' '); break; }
        out.push(line); line = words[i];
      }
      return out.concat(line).map((l) => this.clip(l, size, weight, max));
    }

    /** One line of text; returns its width. */
    say(text, x, y, size, weight, fill, o) {
      const { anchor = 'start', max = Infinity } = o || {};
      const s = this.clip(text, size, weight, max), w = this.measure(s, size, weight);
      const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
      if (this.m.pending || this.hush) this.nodes.push({ type: 'rect', x: left, y: y - size * 0.72, w, h: size * 0.72, r: size * 0.2, fill: this.quiet });
      else this.nodes.push({ type: 'text', x, y, text: s, size, weight, fill, anchor });
      return w;
    }

    rect(x, y, w, h, r, fill) { return this.nodes.push({ type: 'rect', x, y, w, h, r, fill }); }

    rule(x1, x2, y) { return this.rect(x1, y, x2 - x1, 1.5, 0, { line: [x1, 0, x2, 0], stops: [[0, this.hair], [0.75, this.hair], [1, fade(this.t.text, 0.02)]] }); }

    headlineSize(max, largest) { return Math.min(largest, max / (this.measure(this.m.login, 100, 800) / 100 + TRACK * this.m.login.length)); }

    headline(x, y, size, anchor) {
      // letter spacing also trails the last letter, so centred text is nudged by half of it
      this.nodes.push({ type: 'text', role: 'handle', x: anchor === 'middle' ? x + size * TRACK / 2 : x - size * 0.03, y, text: this.m.login, size, weight: 800, anchor, track: TRACK, fill: { line: [0, y - size * 0.75, 0, y + size * 0.2], stops: [[0, this.t.ink[0]], [1, this.t.ink[1]]] } });
    }
  }

  return CardSceneWords;
});

/* ---- js/core/scene/seal.js ---- */
/** The medallion. */
JB.module('pg.handleCard.parts.SceneSeal', (JB) => {
  const seal = JB.require('pg.handleCard.seal');
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneWords = JB.require('pg.handleCard.parts.SceneWords');

  class CardSceneSeal extends CardSceneWords {
    foil(x1, y1, x2, y2) { return { line: [x1, y1, x2, y2], stops: this.t.foil.map((c, i) => [i / (this.t.foil.length - 1), c]) }; }

    /* ---------- seal ---------- */
    medallion(cx, cy, R) {
      const metal = this.foil(-150, -150, 150, 150); // the seal is drawn in its own units, 200 to the rim
      const line = (d, stroke, width, opacity, role) => this.nodes.push({ type: 'path', role, d, x: cx, y: cy, scale: R / 200, stroke, width, opacity });
      const circle = (r) => 'M' + r.toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + (-r).toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + r.toFixed(1) + ' 0Z';
      const active = this.on('activity') && this.m.activity;
      seal.engrave(this.m.login, this.opts.pattern, 86, active ? 164 : 194).forEach((s) => line(s.d, this.m.pending ? this.t.text : metal, s.w, this.m.pending ? 0.16 : s.o, 'weave'));
      if (active) {
        // two layers so quiet days recede behind busy ones
        const marks = seal.bezel(this.m.activity.steps, 175, 200);
        [[false, 0.3], [true, 1]].forEach(([is, o]) => {
          const d = marks.filter((x) => x.on === is).map((x) => x.d).join('');
          if (d) line(d, this.m.pending ? this.t.text : metal, 2.3, this.m.pending ? 0.2 : o, 'bezel');
        });
      }
      const face = R * 0.365;
      line(circle(80), this.m.pending ? this.t.text : metal, 1.6, this.m.pending ? 0.2 : 0.95);
      this.nodes.push({ type: 'avatar', x: cx, y: cy, r: face, fill: this.m.pending ? this.quiet : fade(this.t.text, 0.12), letter: this.m.pending ? '' : this.m.login[0].toUpperCase(), ink: this.t.text });
    }
  }

  return CardSceneSeal;
});

/* ---- js/core/scene/facts.js ---- */
/** Numbers, shares and best work. */
JB.module('pg.handleCard.parts.SceneFacts', (JB) => {
  const { compact } = JB.require('pg.handleCard.profile');
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneSeal = JB.require('pg.handleCard.parts.SceneSeal');

  const MARKS = { // what a score counts, 24 x 24
    star: 'M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 18l-6.3 3.4L7 14.3l-5.2-5 7.1-.9z',
    heart: 'M12 21.2C5.6 16.4 2 12.9 2 8.6 2 5.5 4.4 3.2 7.3 3.2c1.9 0 3.6 1 4.7 2.6 1.1-1.6 2.8-2.6 4.7-2.6 2.9 0 5.3 2.3 5.3 5.4 0 4.3-3.6 7.8-10 12.6z',
    up: 'M12 4.2l9.6 15.6H2.4z',
  };

  class CardSceneFacts extends CardSceneSeal {
    /** Numbers over labels from `x` in `dir`, made smaller together if they would not fit in `w`. `y`: baseline of the numbers. */
    statRow(x, y, w, big, small, gap, dir) {
      const width = ([v, l], k) => Math.max(this.measure(v, big * k, 700), this.measure(l, small, 500));
      const need = (k) => this.stats.reduce((s, e) => s + width(e, k), 0) + gap * k * (this.stats.length - 1);
      let k = 1;
      while (k > 0.5 && need(k) > w) k -= 0.02;
      const anchor = dir < 0 ? 'end' : 'start';
      let at = x;
      (dir < 0 ? this.stats.slice().reverse() : this.stats).forEach((e) => {
        this.say(e[0], at, y, big * k, 700, this.t.text, { anchor });
        this.say(e[1], at, y + small * 1.6, small, 500, this.t.muted, { anchor });
        at += (width(e, k) + gap * k) * dir;
      });
      return Math.abs(at - x) - gap * k;
    }

    percent(l) { return Math.round(l.share * 100) + '%'; }

    /** A bar over up to three rows; `ys` are four shared baselines. */
    languageColumn(x, ys, w, size) {
      const h = size * 0.45, gap = h * 0.35, room = w - gap * (this.m.mix.length - 1), y = ys[0] - size * 0.55;
      const inks = [this.t.foil[0], this.t.foil[1], this.t.foil[2], fade(this.t.text, 0.22)];
      let at = x;
      this.m.mix.forEach((l, i) => { const seg = room * l.share; this.rect(at, y, seg, h, Math.min(h / 2, seg / 2), this.m.pending ? this.quiet : inks[i]); at += seg + gap; });
      this.m.mix.slice(0, 3).forEach((l, i) => {
        const d = size * 0.56;
        if (!this.m.pending) this.rect(x, ys[i + 1] - d * 1.12, d, d, d / 2, inks[i]);
        const pw = this.say(this.percent(l), x + w, ys[i + 1], size, 500, this.t.muted, { anchor: 'end' });
        this.say(l.name, x + size * 1.15, ys[i + 1], size, 600, this.t.text, { max: w - pw - size * 2 });
      });
    }

    repoColumn(x, ys, w, size) {
      this.say(this.m.top.length ? this.site.labels.top : this.site.labels.none, x, ys[0], size, 500, this.t.muted, { max: w });
      this.m.top.forEach((r, i) => {
        const y = ys[i + 1];
        let used = 0;
        if (r.score) {
          used = this.say(compact(r.score), x + w, y, size, 600, this.t.text, { anchor: 'end' });
          if (!this.m.pending) this.nodes.push({ type: 'path', d: MARKS[this.site.mark], x: x + w - used - size * 1.14, y: y - size * 0.83, scale: size / 25, fill: this.t.foil[1] });
          used += size * 1.7;
        } else if (r.note) used = this.say(r.note, x + w, y, size, 500, this.t.muted, { anchor: 'end' }) + size;
        this.say(r.name, x, y, size, 600, this.t.text, { max: w - used });
      });
    }

    detailRow(x, ys, w, size, gap) {
      const both = this.hasLanguages && this.hasRepos, lw = both ? (w - gap) * 0.45 : w;
      if (this.hasLanguages) this.languageColumn(x, ys, lw, size);
      if (this.hasRepos) this.repoColumn(both ? x + lw + gap : x, ys, both ? w - lw - gap : w, size);
    }
  }

  return CardSceneFacts;
});

/* ---- js/core/scene/panels.js ---- */
/** The year of contributions, and the activity overview. */
JB.module('pg.handleCard.parts.ScenePanels', (JB) => {
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const { calendarText, percent } = JB.require('pg.handleCard.year');
  const CardSceneFacts = JB.require('pg.handleCard.parts.SceneFacts');
  const LEVELS = [0, 0.32, 0.55, 0.78, 1]; // strength of the foil for a quiet to a busy day

  class CardScenePanels extends CardSceneFacts {
    /** Draws a panel, in quiet blocks while its facts are on their way. */
    panel(id, draw) { this.hush = !!this.m.pending || (this.m.waiting || []).includes(id); const out = draw(); this.hush = false; return out; }

    weeks() { return Math.ceil(this.m.calendar.levels.length / 7); }

    /** One square a day, a column for each week. All squares of a level are one path. `x`, `y`: top left; `step`: from day to day. */
    calendarGrid(x, y, step) {
      const s = step * 0.8, r = s * 0.24, days = ['', '', '', '', ''], n = (v) => v.toFixed(1), turn = (dx, dy) => 'a' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(dx * r) + ' ' + n(dy * r);
      const square = 'h' + n(s - 2 * r) + turn(1, 1) + 'v' + n(s - 2 * r) + turn(-1, 1) + 'h' + n(2 * r - s) + turn(-1, -1) + 'v' + n(2 * r - s) + turn(1, -1) + 'z';
      Array.from(this.m.calendar.levels).forEach((level, i) => { if (level !== '-') days[level] += 'M' + n(x + Math.floor(i / 7) * step + r) + ' ' + n(y + (i % 7) * step) + square; });
      const foil = this.foil(x, y, x + this.weeks() * step, y);
      days.forEach((d, level) => {
        if (d) this.nodes.push({ type: 'path', role: 'calendar', d, x: 0, y: 0, scale: 1, fill: level ? { line: foil.line, stops: foil.stops.map(([at, c]) => [at, fade(c, LEVELS[level])]) } : fade(this.t.text, 0.1) });
      });
    }

    /** Four arms from a centre, as on a GitHub profile. `r`: the length of an arm that stands for everything. */
    overviewArms(cx, cy, r, size) {
      const o = this.m.overview, arms = [[0, -1], [1, 0], [0, 1], [-1, 0]], quiet = this.hush;
      const path = (d, stroke, width, opacity) => this.nodes.push({ type: 'path', role: 'calendar', d, x: 0, y: 0, scale: 1, stroke, width, opacity });
      const to = (i, share) => (cx + arms[i][0] * r * share).toFixed(1) + ' ' + (cy + arms[i][1] * r * share).toFixed(1);
      path('M' + to(0, 1) + 'L' + to(2, 1) + 'M' + to(3, 1) + 'L' + to(1, 1), this.t.text, 1.5, 0.3);
      if (!quiet) {
        const most = Math.max(...o.map((k) => k.share)), d = 'M' + o.map((k, i) => to(i, k.share / most)).join('L') + 'Z', foil = this.foil(cx - r, cy - r, cx + r, cy + r);
        this.nodes.push({ type: 'path', role: 'calendar', d, x: 0, y: 0, scale: 1, fill: { line: foil.line, stops: foil.stops.map(([at, c]) => [at, fade(c, 0.28)]) } });
        path(d, foil, 2.5, 1);
        path(o.map((k, i) => 'M' + to(i, k.share / most) + 'h.01').join(''), foil, 8, 1);
      }
      const words = (i) => percent(o[i]) + ' ' + o[i].name;
      this.say(words(0), cx, cy - r - 9, size, 500, this.t.muted, { anchor: 'middle' });
      this.say(words(2), cx, cy + r + 9 + size * 0.74, size, 500, this.t.muted, { anchor: 'middle' });
      [[1, 'start', 1], [3, 'end', -1]].forEach(([i, anchor, side]) => {
        this.say(percent(o[i]), cx + side * (r + 12), cy - 3, size, 700, this.t.text, { anchor });
        this.say(o[i].name, cx + side * (r + 12), cy + size, size, 500, this.t.muted, { anchor });
      });
    }

    /** The same as four columns: a bar over a share over its name. `y`: baseline of the names. */
    overviewRow(x, y, w, big, small, gap) {
      const col = (w - gap * 3) / 4, h = small * 0.34, top = y - small * 1.5 - big * 0.74 - h * 3.4, foil = this.foil(x, 0, x + w, 0);
      const list = [3, 0, 2, 1].map((i) => this.m.overview[i]); // commits first when read as a row
      list.forEach((k, i) => {
        const at = x + i * (col + gap);
        this.rect(at, top, col, h, h / 2, fade(this.t.text, 0.12));
        if (k.share && !this.hush) this.rect(at, top, Math.max(h, col * k.share), h, h / 2, foil);
        this.say(percent(k), at, y - small * 1.5, big, 700, this.t.text);
        this.say(k.name, at, y, small, 500, this.t.muted, { max: col });
      });
      return top;
    }

    /** The band of the wide shape. `y`: its top. */
    panelRow(x, y, w) {
      const step = 13.4, size = 18, year = this.hasCalendar && this.weeks() * step, both = this.hasCalendar && this.hasOverview;
      if (this.hasCalendar) this.panel('calendar', () => {
        this.calendarGrid(both ? x : x + w - year, y + (both ? 48 : 39), step);
        if (both) { this.say(calendarText(this.m.calendar), x, y + 34, size, 500, this.t.muted, { max: year }); return; }
        this.say(this.m.calendar.total.toLocaleString('en-US'), x, y + 84, 42, 700, this.t.text);
        this.say(calendarText(this.m.calendar).replace(/^\S+ /, ''), x, y + 114, size, 500, this.t.muted, { max: w - year - 40 });
      });
      if (this.hasOverview) this.panel('overview', () => (both ? this.overviewArms(x + w - 166, y + 87, 42, 16) : this.overviewRow(x, y + 121, w, 34, size, 40)));
    }
  }

  return CardScenePanels;
});

/* ---- js/core/scene/shapes.js ---- */
/** The three shapes. */
JB.module('pg.handleCard.parts.SceneShapes', (JB) => {
  const CardScenePanels = JB.require('pg.handleCard.parts.ScenePanels');

  const { calendarText } = JB.require('pg.handleCard.year');

  class CardSceneShapes extends CardScenePanels {
    /* ---------- shapes ---------- */
    wide() {
      const P = 64, BAND = 170, low = this.details || this.panels, floor = low ? 454 : this.H, f = low ? 1 : 1.16;
      const R = low ? 196 : 250, cx = this.W - P - R + (low ? 0 : 6), cy = floor / 2 + (low ? 6 : 0), w = cx - R - 52 - P;
      this.medallion(cx, cy, R);

      const name = 25 * f, big = this.headlineSize(w, 104 * f), small = 20 * f, lead = 30 * f, num = 42 * f, label = 17.5 * f;
      const bio = this.on('bio') && this.m.bio ? this.wrap(this.m.bio, small, 500, w, 2) : [];
      const rows = [name * 0.74, 20 * f + big * 0.76, big * 0.24 + small * 0.9 + 10 * f + (bio.length ? (bio.length - 1) * lead : 0), bio.length ? lead + 4 * f : 0, this.stats.length ? 38 * f + num * 0.74 + label * 1.6 : 0];
      let y = (floor - rows.reduce((a, b) => a + b, 0)) / 2 + (low ? 6 : 0);
      this.say(this.above, P, y += rows[0], name, 600, this.t.text, { max: w });
      this.headline(P, y += rows[1], big);
      y += rows[2];
      bio.forEach((l, i) => this.say(l, P, y - (bio.length - 1 - i) * lead, small, 500, this.t.text));
      this.say(this.meta, P, y += rows[3], small * (bio.length ? 0.92 : 1), 500, this.t.muted, { max: w });
      if (this.stats.length) this.statRow(P, y + rows[4] - label * 1.6, w, num, label, 40 * f, 1);

      let top = floor + 4;
      if (this.panels) { this.rule(P, this.W - P, top); this.panelRow(P, top, this.W - P * 2); top += BAND; }
      if (this.details) { this.rule(P, this.W - P, top); this.detailRow(P, [40, 69, 95, 121].map((v) => top + v), this.W - P * 2, 18, 72); }
      if (this.panels && this.details) this.H += BAND; // one band fits, two need a taller card
    }

    portrait() {
      const P = 80, w = this.W - P * 2, mid = this.W / 2, step = this.hasCalendar ? w / this.weeks() : 0;
      const need = (this.hasCalendar ? step * 7 + 41 : 0) + (this.hasOverview ? 92 : 0) + (this.hasCalendar && this.hasOverview ? 46 : 0) + 94;
      if (this.panels) this.H += Math.round(this.details ? need : Math.max(0, need - 300)); // hidden details leave their room
      let floor = this.H - 84;
      if (this.details) {
        const ys = [0, 1, 2, 3].map((i) => this.H - 78 - (3 - i) * 45);
        this.detailRow(P, ys, w, 30, 64);
        floor = ys[0] - 68;
        this.rule(P, this.W - P, floor);
        floor -= 48;
      }
      if (this.panels) {
        if (this.hasOverview) floor = this.panel('overview', () => this.overviewRow(P, floor, w, 34, 25, 32)) - (this.hasCalendar ? 46 : 0);
        if (this.hasCalendar) this.panel('calendar', () => { floor -= step * 7; this.calendarGrid(P, floor, step); this.say(calendarText(this.m.calendar), P, floor -= 20, 29, 500, this.t.muted, { max: w }); floor -= 21; });
        this.rule(P, this.W - P, floor -= 46);
        floor -= 48;
      }
      if (this.stats.length) {
        const step = w / this.stats.length;
        const num = Math.min(62, ...this.stats.map(([v]) => 62 * (step - 34) / this.measure(v, 62, 700)));
        const small = Math.max(21, Math.min(28, ...this.stats.map(([, l]) => 28 * (step - 12) / this.measure(l, 28, 500))));
        this.stats.forEach(([v, l], i) => { const x = P + step * (i + 0.5); this.say(v, x, floor - 46, num, 700, this.t.text, { anchor: 'middle' }); this.say(l, x, floor, small, 500, this.t.muted, { anchor: 'middle', max: step - 12 }); });
        floor -= 46 + 62 * 0.74 + 40;
      }
      const big = this.headlineSize(w, 124);
      const bio = this.on('bio') && this.m.bio ? this.wrap(this.m.bio, 32, 500, w, 2) : [];
      const text = 28 + 24 + big + 30 + (bio.length ? bio.length * 45 + 6 : 0) + 24;
      const R = Math.min(330, (floor - text - 38 - 58) / 2);
      const top = 58 + (floor - 58 - text - 38 - R * 2) / 2;
      this.medallion(mid, top + R, R);
      let y = top + R * 2 + 38 + 28;
      this.say(this.above, mid, y, 36, 600, this.t.text, { anchor: 'middle', max: w });
      this.headline(mid, y += 24 + big * 0.78, big, 'middle');
      y += big * 0.22 + 30 + 14;
      bio.forEach((l, i) => this.say(l, mid, y + i * 45, 32, 500, this.t.text, { anchor: 'middle' }));
      this.say(this.meta, mid, y + (bio.length ? bio.length * 45 + 4 : 0), 29, 500, this.t.muted, { anchor: 'middle', max: w });
    }

    strip() {
      const R = 122, cx = 40 + R, mid = this.H / 2, x = cx + R + 40, right = this.W - 56;
      this.medallion(cx, mid, R);
      const used = this.stats.length ? this.statRow(right, mid + 8, 470, 46, 20, 38, -1) + 48 : 0;
      const w = right - used - x, big = this.headlineSize(w, 92);
      const top = mid - (24 * 0.74 + 16 + big * 0.98) / 2;
      this.say(this.above, x, top + 18, 24, 600, this.t.muted, { max: w });
      this.headline(x, top + 18 + 16 + big * 0.76, big);
    }
  }

  return CardSceneShapes;
});

/* ---- js/core/scene.js ---- */
/**
 * Scene: lays a card out as a flat list of shapes, once, with no DOM. Two painters draw the same list
 * (SVG on the page, canvas for the PNG), so the download always matches the screen.
 *
 *   build(model, { theme, pattern, layout, show }, measure) -> { w, h, base, lights, grain, nodes }
 *   measure(text, size, weight) -> width in px
 *   nodes: rect { x, y, w, h, r, fill } · text { x, y, text, size, weight, fill, anchor, track }
 *          avatar { x, y, r, fill, letter, ink } · path { d, x, y, scale, fill } or { d, x, y, stroke, width, opacity }
 *   a fill or stroke is a colour or a gradient { line: [x1, y1, x2, y2], stops: [[offset, colour], …] }
 *
 * The seal is the flexible part: it takes the room the visible sections leave.
 */
JB.module('pg.handleCard.scene', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { compact, count, label, units, period } = JB.require('pg.handleCard.profile');
  const { KINDS } = JB.require('pg.handleCard.year');
  const sites = JB.require('pg.handleCard.siteList');
  const { fade, TRACK } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneShapes = JB.require('pg.handleCard.parts.SceneShapes');

  /** Stand-ins used while loading: same layout, quiet blocks instead of words. `waiting` in a model lists the parts that are one. */
  const waiting = { calendar: { total: 1000, levels: '0'.repeat(368) }, overview: KINDS.map((name) => ({ name, share: 0.25 })) };
  const placeholder = (login, site) => ({
    pending: true, site, login, name: 'Loading name', bio: 'Loading a short biography for this card', place: '', since: 2020,
    stats: ['Followers', 'Repos', 'Stars'].map((many) => ({ n: 100, many })), mix: [{ name: 'Language', share: 0.6 }, { name: 'Another', share: 0.3 }, { name: 'Third', share: 0.1 }],
    top: [{ name: 'first-repository', score: 10 }, { name: 'second-one', score: 10 }, { name: 'third-repo', score: 10 }],
    activity: { steps: new Array(O.columns).fill(0), total: 100, days: 30, unit: 'event' },
    calendar: sites.byId(site).extras.includes('calendar') ? waiting.calendar : null,
    overview: sites.byId(site).extras.includes('overview') ? waiting.overview : null,
  });

  function build(m, opts, measure) { return new CardScene(m, opts, measure).run(); }

  /** Lays out one card. */
  class CardScene extends CardSceneShapes {
    run() {
      this.t = this.opts.theme;
      this.shape = this.opts.layout;
      this.W = this.shape.w;
      this.H = this.shape.h;
      this.nodes = [];
      this.quiet = fade(this.t.text, 0.14);
      this.hair = fade(this.t.text, 0.2);

      /* ---------- facts ---------- */
      this.site = sites.byId(this.m.site);
      this.stats = [];
      if (this.on('stats')) this.stats.push(...this.m.stats.map((x) => [count(x), label(x)]));
      if (this.on('activity') && this.m.activity) {
        const a = this.m.activity, unit = units(a);
        this.stats.push([compact(a.total) + (a.capped ? '+' : ''), unit[0].toUpperCase() + unit.slice(1) + ', ' + period(a, true)]);
      }
      this.hasLanguages = this.on('languages') && this.m.mix.length > 0;
      this.hasRepos = this.on('repos');
      this.details = this.hasLanguages || this.hasRepos;
      this.hasCalendar = this.on('calendar') && !!this.m.calendar;
      this.hasOverview = this.on('overview') && !!this.m.overview;
      this.panels = this.hasCalendar || this.hasOverview;

      this.meta = (this.on('bio') && this.m.place ? this.m.place + ', on ' : 'On ') + this.site.name + (this.m.since ? ' since ' + this.m.since : '');
      this.above = this.m.name === this.m.login ? this.site.name : this.m.name; // never the same word twice

      this[this.shape.id](); // wide, portrait or strip; may make the card taller
      const reach = Math.max(this.W, this.H);
      return { w: this.W, h: this.H, base: this.t.base, grain: this.t.grain, lights: this.t.lights.map(([x, y, r, c, a]) => ({ x: x * this.W, y: y * this.H, r: r * reach, inner: fade(c, a), mid: fade(c, a * 0.42), outer: fade(c, 0) })), nodes: this.nodes };
    }
  }

  return { build, placeholder, waiting, TRACK };
});

/* ---- js/core/svg.js ---- */
/** Paints a scene as an SVG string for the page. Profile text is always escaped. */
JB.module('pg.handleCard.svg', (JB) => {
  const { esc } = JB.require('dom');
  const n = (v) => +v.toFixed(2);
  const stops = (list) => list.map(([at, c]) => '<stop offset="' + n(at) + '" stop-color="' + c + '"/>').join('');

  /** @param {{ label: string, picture?: string, texture?: string }} o  picture and texture are data addresses */
  return function toSVG(scene, o) {
    const defs = new Map(); // gradient markup -> id, so equal gradients are written once
    const ink = (c) => {
      if (typeof c === 'string') return c;
      const [x1, y1, x2, y2] = c.line.map(n), key = ' gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(c.stops);
      if (!defs.has(key)) defs.set(key, 'hc-g' + defs.size);
      return 'url(#' + defs.get(key) + ')';
    };
    const at = (s) => (s.x || s.y || s.scale !== 1 ? ' transform="translate(' + n(s.x) + ' ' + n(s.y) + ')' + (s.scale === 1 ? '' : ' scale(' + +s.scale.toFixed(4) + ')') + '"' : '');
    const role = (s) => (s.role ? ' class="hc-' + s.role + '"' : '');

    const paint = {
      rect: (s) => '<rect x="' + n(s.x) + '" y="' + n(s.y) + '" width="' + n(s.w) + '" height="' + n(s.h) + '" rx="' + n(s.r) + '" fill="' + ink(s.fill) + '"/>',
      path: (s) => '<path' + role(s) + (s.role === 'weave' ? ' pathLength="1"' : '') + ' d="' + s.d + '"' + at(s) + (s.stroke ? ' fill="none" stroke="' + ink(s.stroke) + '" stroke-width="' + n(s.width) + '" stroke-linecap="round" opacity="' + n(s.opacity) + '"' : ' fill="' + ink(s.fill) + '"') + '/>',
      text: (s) => '<text' + role(s) + ' x="' + n(s.x) + '" y="' + n(s.y) + '" font-size="' + n(s.size) + '" font-weight="' + s.weight + '" fill="' + ink(s.fill) + '"' +
        (s.anchor && s.anchor !== 'start' ? ' text-anchor="' + s.anchor + '"' : '') + (s.track ? ' letter-spacing="' + n(s.track * s.size) + '"' : '') + '>' + esc(s.text) + '</text>',
      avatar: (s) => {
        const c = ' cx="' + n(s.x) + '" cy="' + n(s.y) + '" r="' + n(s.r) + '"';
        return '<circle' + c + ' fill="' + s.fill + '"/>' + (o.picture
          ? '<clipPath id="hc-face"><circle' + c + '/></clipPath><image href="' + esc(o.picture) + '" x="' + n(s.x - s.r) + '" y="' + n(s.y - s.r) + '" width="' + n(s.r * 2) + '" height="' + n(s.r * 2) + '" clip-path="url(#hc-face)" preserveAspectRatio="xMidYMid slice"/>'
          : '<text x="' + n(s.x) + '" y="' + n(s.y + s.r * 0.36) + '" font-size="' + n(s.r) + '" font-weight="700" text-anchor="middle" fill="' + s.ink + '">' + esc(s.letter) + '</text>');
      },
    };

    const full = 'width="' + scene.w + '" height="' + scene.h + '"';
    const body = scene.nodes.map((s) => paint[s.type](s)).join('');
    const base = ink({ line: [0, 0, scene.w, scene.h], stops: scene.base.map((c, i) => [i / (scene.base.length - 1), c]) });
    return '<svg viewBox="0 0 ' + scene.w + ' ' + scene.h + '" role="img" aria-label="' + esc(o.label) + '" xmlns="http://www.w3.org/2000/svg"><defs>' +
      [...defs].map(([markup, id]) => '<linearGradient id="' + id + '"' + markup + '</linearGradient>').join('') +
      scene.lights.map((l, i) => '<radialGradient id="hc-l' + i + '" gradientUnits="userSpaceOnUse" cx="' + n(l.x) + '" cy="' + n(l.y) + '" r="' + n(l.r) + '">' + stops([[0, l.inner], [0.5, l.mid], [1, l.outer]]) + '</radialGradient>').join('') +
      (o.texture ? '<pattern id="hc-grain" patternUnits="userSpaceOnUse" width="256" height="256"><image href="' + esc(o.texture) + '" width="256" height="256"/></pattern>' : '') + '</defs>' +
      '<rect ' + full + ' fill="' + base + '"/>' + scene.lights.map((l, i) => '<rect ' + full + ' fill="url(#hc-l' + i + ')"/>').join('') +
      (o.texture ? '<rect ' + full + ' fill="url(#hc-grain)"/>' : '') + body + '</svg>';
  };
});

/* ---- js/ui/painter.js ---- */
/** Browser side of drawing: measures text, loads the avatar and paints a scene to a canvas for the PNG. */
JB.module('pg.handleCard.painter', () => {
  const FONT = "'Plus Jakarta Sans', 'Jakarta Fallback', system-ui, sans-serif";
  const EXPORT_SCALE = 2;
  const pen = document.createElement('canvas').getContext('2d');
  const font = (size, weight) => weight + ' ' + size + 'px ' + FONT;

  /** Measured at 100px and scaled, so widths do not depend on hinting at small sizes. */
  function measure(text, size, weight) { pen.font = font(100, weight); return pen.measureText(text).width * size / 100; }

  /** The font has separate files per script; ask for the letters this card uses before measuring. */
  const fontsFor = (text) => (document.fonts ? Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(font(40, w), text))).catch(() => {}) : Promise.resolve());

  /** As a data address: a canvas with a cross-site picture could not be saved. */
  async function loadAvatar(url) {
    const blob = await (await fetch(url)).blob();
    return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  }

  /** Surface texture as a 256px tile, made once: fine grain, or horizontal strokes for brushed metal. */
  const tiles = {};
  function texture(kind) {
    if (tiles[kind]) return tiles[kind];
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d'), img = ctx.createImageData(256, 256);
    let seed = 20261223;
    const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let y = 0; y < 256; y++) {
      const stroke = roll(), phase = roll() * 6.283;
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const v = kind === 'brushed' ? stroke * 0.75 + 0.25 * roll() + 0.12 * Math.sin((x / 256) * 6.283 + phase) : roll();
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 255 : 0;
        img.data[i + 3] = Math.abs(v - 0.5) * (kind === 'brushed' ? 30 : 22);
      }
    }
    ctx.putImageData(img, 0, 0);
    return (tiles[kind] = { canvas: c, url: c.toDataURL() });
  }

  function ink(c, paint) {
    if (typeof paint === 'string') return paint;
    const g = c.createLinearGradient(...paint.line);
    paint.stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    return g;
  }

  function text(c, o) {
    c.font = font(o.size, o.weight); c.fillStyle = ink(c, o.fill); c.textAlign = o.anchor === 'end' ? 'right' : o.anchor === 'middle' ? 'center' : 'left';
    if (!o.track) { c.fillText(o.text, o.x, o.y); return; }
    if ('letterSpacing' in c) { c.letterSpacing = o.track * o.size + 'px'; c.fillText(o.text, o.x, o.y); c.letterSpacing = '0px'; return; }
    let x = o.x - (o.anchor === 'middle' ? (c.measureText(o.text).width + o.track * o.size * o.text.length) / 2 : 0); c.textAlign = 'left'; // older Safari: place the letters one by one
    for (const ch of o.text) { c.fillText(ch, x, o.y); x += c.measureText(ch).width + o.track * o.size; }
  }
  function box(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  }

  async function toPNG(scene, picture) {
    const canvas = document.createElement('canvas');
    canvas.width = scene.w * EXPORT_SCALE; canvas.height = scene.h * EXPORT_SCALE;
    const c = canvas.getContext('2d');
    let face = null;
    if (picture) { face = new Image(); face.src = picture; await face.decode(); }
    c.scale(EXPORT_SCALE, EXPORT_SCALE);
    const cover = (paint) => { c.fillStyle = paint; c.fillRect(0, 0, scene.w, scene.h); };
    cover(ink(c, { line: [0, 0, scene.w, scene.h], stops: scene.base.map((v, i) => [i / (scene.base.length - 1), v]) }));
    scene.lights.forEach((l) => { const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); g.addColorStop(0, l.inner); g.addColorStop(0.5, l.mid); g.addColorStop(1, l.outer); cover(g); });
    cover(c.createPattern(texture(scene.grain).canvas, 'repeat'));
    scene.nodes.forEach((o) => {
      c.save();
      if (o.type === 'text') text(c, o);
      else if (o.type === 'rect') { box(c, o.x, o.y, o.w, o.h, o.r); c.fillStyle = ink(c, o.fill); c.fill(); }
      else if (o.type === 'path') {
        c.translate(o.x, o.y); c.scale(o.scale, o.scale);
        if (o.stroke) { c.strokeStyle = ink(c, o.stroke); c.lineWidth = o.width; c.lineCap = 'round'; c.globalAlpha = o.opacity; c.stroke(new Path2D(o.d)); }
        else { c.fillStyle = ink(c, o.fill); c.fill(new Path2D(o.d)); }
      } else {
        c.beginPath(); c.arc(o.x, o.y, o.r, 0, Math.PI * 2); c.fillStyle = o.fill; c.fill();
        if (face) { c.clip(); c.drawImage(face, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2); }
        else { c.font = font(o.r, 700); c.textAlign = 'center'; c.fillStyle = o.ink; c.fillText(o.letter, o.x, o.y + o.r * 0.36); }
      }
      c.restore();
    });
    return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('empty image'))), 'image/png'));
  }

  return { measure, fontsFor, loadAvatar, texture, toPNG };
});

/* ---- js/ui/pattern-picker.js ---- */
/** The pattern choices. Each preview is the visitor's own seal, in the finish of the card. */
JB.module('pg.handleCard.PatternPicker', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const seal = JB.require('pg.handleCard.seal');
  const { h } = JB.require('dom');

  class PatternPicker extends JB.core.Component {
    init() {
      this.swatches = O.patterns.map((p) => h('span', { class: 'hc-seal', 'aria-hidden': 'true' }));
      this.el.append(...O.patterns.map((p, i) => h('label', { class: 'hc-theme' },
        h('input', { type: 'radio', name: 'hc-pattern', value: p.id, class: 'jb-sr' }), this.swatches[i], h('span', null, p.name))));
    }

    draw(handle, theme) {
      const key = handle.toLowerCase() + ' ' + theme.id;
      if (key === this.drawn) return;
      this.drawn = key;
      this.el.style.setProperty('--base', theme.base.join(','));
      this.el.style.setProperty('--light', theme.lights[0][3]);
      const stops = theme.foil.map((c, i) => '<stop offset="' + i / (theme.foil.length - 1) + '" stop-color="' + c + '"/>').join('');
      O.patterns.forEach((p, i) => {
        const id = 'hc-foil-' + p.id;
        this.swatches[i].innerHTML = '<svg viewBox="-200 -200 400 400" fill="none" stroke="url(#' + id + ')" stroke-linecap="round"><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="-150" y1="-150" x2="150" y2="150">' + stops + '</linearGradient>' +
          seal.preview(handle, p.id).map((m) => '<path d="' + m.d + '" stroke-width="' + m.w.toFixed(1) + '" opacity="' + m.o.toFixed(2) + '"/>').join('') + '</svg>';
      });
    }
  }
  return PatternPicker;
});

/* ---- js/ui/options-panel.js ---- */
/** Theme, pattern, shape and section controls. Emits 'change' with the part of the state that changed. */
JB.module('pg.handleCard.OptionsPanel', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const PatternPicker = JB.require('pg.handleCard.PatternPicker');
  const { h, qs, qsa } = JB.require('dom');

  class OptionsPanel extends JB.core.Component {
    init() {
      const radio = (name, value) => h('input', { type: 'radio', name, value, class: 'jb-sr' });
      qs('#hc-themes', this.el).append(...O.themes.map((t) => h('label', { class: 'hc-theme' }, radio('hc-theme', t.id),
        h('span', { class: 'hc-swatch', 'aria-hidden': 'true', style: { '--base': t.base.join(','), '--light': t.lights[0][3], '--light2': t.lights[1][3], '--foil': t.foil.join(','), '--ink': t.text } }, h('i')), h('span', null, t.name))));
      this.patterns = new PatternPicker(qs('#hc-patterns', this.el)).mount();
      qs('#hc-layouts', this.el).append(...O.layouts.map((l) => h('label', { class: 'hc-shape' }, radio('hc-layout', l.id),
        h('span', { class: 'hc-frame ' + l.id, 'aria-hidden': 'true' }), h('span', null, l.name))));
      this.names = Object.fromEntries(O.sections.map((s) => [s.id, h('span', null, s.name)]));
      qs('#hc-sections', this.el).append(...O.sections.map((s) => h('label', { class: 'hc-toggle' }, this.names[s.id],
        h('span', { class: 'jb-switch' }, h('input', { type: 'checkbox', name: 'hc-section', value: s.id }), h('span')))));

      this.year = qs('#hc-year', this.el);

      this.listen(this.el, 'change', () => {
        const picked = (name) => qs('input[name="' + name + '"]:checked', this.el).value;
        this.emit('change', { theme: picked('hc-theme'), pattern: picked('hc-pattern'), layout: picked('hc-layout'), year: Number(this.year.value) || null, hide: qsa('input[name="hc-section"]', this.el).filter((i) => !i.checked).map((i) => i.value) });
      });
    }

    /** Show `state` of a card from `site`; `shape` is the layout really on screen, whose size decides which sections fit; `since`: the first year. */
    update(state, shape, site, since) {
      this.showYears(state.year, site.years, since);
      this.names.languages.textContent = site.labels.mix;
      this.names.repos.textContent = site.labels.top;
      qsa('input[name="hc-section"]', this.el).forEach((i) => { i.closest('label').hidden = ['calendar', 'overview'].includes(i.value) && !site.extras.includes(i.value); });
      this.patterns.draw(state.handle, O.theme(state.theme));
      ['theme', 'pattern', 'layout'].forEach((key) => qsa('input[name="hc-' + key + '"]', this.el).forEach((i) => { i.checked = i.value === state[key]; }));
      let missing = 0;
      qsa('input[name="hc-section"]', this.el).forEach((i) => {
        i.checked = !state.hide.includes(i.value);
        i.disabled = !shape.fits.includes(i.value);
        i.closest('label').classList.toggle('off', i.disabled);
        missing += i.disabled;
      });
      qs('#hc-fit', this.el).hidden = !missing;
    }

    showYears(picked, offered, since) {
      const now = new Date().getUTCFullYear(), first = Math.min(since || now, picked || now);
      qs('#hc-year-row', this.el).hidden = !offered;
      if (this.year.length !== now - first + 2) this.year.replaceChildren(h('option', { value: '' }, 'Last 12 months'), ...Array.from({ length: now - first + 1 }, (_, i) => h('option', { value: now - i }, String(now - i))));
      this.year.value = picked || '';
    }
  }
  return OptionsPanel;
});

/* ---- js/main/render.js ---- */
/** Drawing the card and its status. */
JB.module('pg.handleCard.main.render', (JB) => (app) => {
  const { qs, h, prefersReducedMotion } = JB.dom;
  const { options: O, link, profile, scene, svg, painter } = JB.pg.handleCard;
  Object.assign(app, { draw, setView, renderStatus });

  /* ---------- derived ---------- */
  const shape = () => (app.state.layout === 'auto' ? O.layout((app.state.edit ? app.small : app.upright).matches ? 'portrait' : 'wide') : O.layout(app.state.layout));
  const shown = app.shown = () => O.sections.map((s) => s.id).filter((id) => !app.state.hide.includes(id));
  const compose = app.compose = (model) => scene.build(model, { theme: O.theme(app.state.theme), pattern: app.state.pattern, layout: shape(), show: shown() }, painter.measure);
  const shareUrl = app.shareUrl = () => {
    const canonical = qs('link[rel="canonical"]').href;
    return (location.protocol === 'file:' ? canonical : location.origin + location.pathname.replace(/index\.html$/, '')) + link.query(app.state);
  };
  const clock = app.clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const minutes = app.minutes = (ms) => { const n = Math.max(1, Math.round(ms / 60e3)); return n === 1 ? '1 minute' : n < 90 ? n + ' minutes' : n < 2880 ? Math.round(n / 60) + ' hours' : Math.round(n / 1440) + ' days'; };

  /* ---------- render ---------- */
  function draw(opts) {
    const s = compose(app.data ? app.model() : scene.placeholder(app.state.handle, app.state.site));
    const finish = O.theme(app.state.theme);
    app.plate.style.setProperty('--ratio', s.w / s.h);
    app.stage.style.setProperty('--light', finish.lights[0][3]);
    app.stage.style.setProperty('--light2', finish.lights[1][3]);
    app.stage.style.setProperty('--foil', finish.foil.join(','));
    app.stage.dataset.grain = finish.grain;
    app.card.innerHTML = svg(s, { label: app.data ? profile.summary(app.model(), app.site(), shown()) : 'Loading the card for ' + app.state.handle, picture: app.picture, texture: painter.texture(finish.grain).url });
    app.card.classList.toggle('loading', !app.data);
    if (opts && !prefersReducedMotion()) app.card.firstChild.classList.add(opts.arrive ? 'arrive' : 'engrave');
    app.panel.update(app.state, shape(), app.site(), app.data && app.data.model.since);
    app.linkBox.value = shareUrl();
    const site = app.site(), website = app.data && app.data.model.website;
    app.profileLink.href = site.address(app.state.handle);
    app.profileLink.replaceChildren(h('i', { class: site.icon, 'aria-hidden': 'true' }), ' Open on ' + site.name);
    app.websiteLink.hidden = !website;
    if (website) app.websiteLink.href = website;
    showLinkEnd();
  }

  /** The end of the address is the part that changes. */
  const showLinkEnd = app.showLinkEnd = () => { app.linkBox.scrollLeft = app.linkBox.scrollWidth; };

  function setView(view) { // 'card' | 'notice'
    app.plate.hidden = view !== 'card';
    app.notice.hidden = view !== 'notice';
    app.result.hidden = view !== 'card';
  }

  function renderStatus() {
    const site = app.site();
    if (!app.data) { app.status.textContent = 'Loading from ' + site.name + '…'; return; }
    const age = Date.now() - app.data.at;
    const kept = 'This is a copy saved ' + minutes(age) + ' ago. ';
    const why = !app.data.problem ? '' : app.data.problem.kind === 'rate-limit' ? kept + site.name + '’s ' + site.limit + ' is used up until ' + clock(app.data.problem.resetAt) + '.' : kept + site.name + ' could not be reached.';
    const { model } = app.data;
    const notes = [model.note && shown().includes('stats') ? model.note : '', site.pictures === false ? site.name + ' does not let other sites copy its pictures, so the card shows an initial.' : '',
      app.missed.length ? (app.missed.length > 1 ? 'The contributions and the activity overview' : app.missed[0] === 'overview' ? 'The activity overview' : 'The contributions') + ' could not be read this time. Refresh tries again.' : ''].filter(Boolean);
    app.status.replaceChildren(
      h('span', { class: app.data.problem ? 'warn' : null }, why || (age < 60e3 ? 'Updated just now.' : 'Updated ' + minutes(age) + ' ago.')), ' ',
      h('button', { type: 'button', id: 'hc-refresh', onclick: () => app.load({ fresh: true }) }, 'Refresh'), ' ',
      h('a', { href: site.address(model.handle), target: '_blank', rel: 'noopener' }, 'Open on ' + site.name), ' ',
      model.website ? h('a', { href: model.website, target: '_blank', rel: 'noopener' }, 'Website') : '', model.website ? ' ' : '',
      h('button', { type: 'button', id: 'hc-text', onclick: app.copyText }, 'Copy as text'),
      notes.length ? h('span', { class: 'note' }, notes.join(' ')) : '');
  }
});

/* ---- js/main/year.js ---- */
/** The contributions and the activity overview of the chosen year. They come after the card and never hold it up. */
JB.module('pg.handleCard.main.year', (JB) => (app) => {
  const { prefersReducedMotion } = JB.dom;
  const { scene } = JB.pg.handleCard;
  const ENGRAVING = 1700; // ms the arriving card is left alone
  Object.assign(app, { loadYear, model, ready, arrived });

  async function loadYear(opts) {
    if (app.asking) app.asking.abort();
    const mine = app.asking = new AbortController(), site = app.site();
    app.parts = {}; app.missed = [];
    app.waiting = site.years ? site.extras.slice() : [];
    if (!site.years) return;
    try {
      await app.client.year(site, app.state.handle, app.state.year, { fresh: opts && opts.fresh, signal: mine.signal }, (id, part) => {
        if (app.asking !== mine) return;
        app.parts[id] = part;
        app.waiting = app.waiting.filter((x) => x !== id);
        if (part === undefined) app.missed.push(id);
        show();
      });
    } catch (e) { if (e.name !== 'AbortError') throw e; }
  }

  /** The profile with the year in it, as it is drawn and shared. */
  function model() {
    if (!app.site().years) return app.data.model;
    const part = (id) => (app.waiting.includes(id) ? scene.waiting[id] : app.parts[id] || null);
    return Object.assign({}, app.data.model, { calendar: part('calendar'), overview: part('overview'), waiting: app.waiting });
  }

  /** Redraws with what has come, but not in the middle of the engraving. */
  function show() {
    clearTimeout(app.later);
    if (!app.data) return;
    const left = app.still - performance.now();
    if (left > 0) app.later = setTimeout(show, left); else { app.draw(); app.renderStatus(); ready(); }
  }
  function arrived() { app.still = prefersReducedMotion() ? 0 : performance.now() + ENGRAVING; }

  /** A link can be copied at once; an image only when nothing on it is still on its way. */
  function ready() {
    const half = app.waiting.some((id) => app.shown().includes(id));
    app.buttons.forEach((b) => { b.disabled = !app.data || (b !== app.copyBtn && half); });
  }
});

/* ---- js/main/load.js ---- */
/** Loading a profile, and what can go wrong. */
JB.module('pg.handleCard.main.load', (JB) => (app) => {
  const { h } = JB.dom;
  const { options: O, painter, siteList: sites, client } = JB.pg.handleCard;
  Object.assign(app, { load });

  function fail(e) {
    const site = app.site(), until = e.resetAt - Date.now(), sampleSite = sites.byId(O.defaults.site);
    const copy = {
      'not-found': ['fa-user-slash', 'No ' + site.name + ' account is called “' + app.state.handle + '”', 'Check the spelling and the site, or paste the address of the profile.'],
      private: ['fa-user-lock', 'This account is not public', 'Its owner asks ' + site.name + ' not to show it to people who are signed out.'],
      'rate-limit': ['fa-hourglass-half', site.name + '’s ' + site.limit + ' is used up', site.why + ' It resets at ' + app.clock(e.resetAt) + ', in ' + app.minutes(until) + '.'],
      offline: ['fa-plug-circle-xmark', site.name + ' could not be reached', 'Check your connection, or whether a browser extension blocks it.'],
      server: ['fa-triangle-exclamation', site.name + ' returned an error', 'This is usually brief. Try again in a moment.'],
    }[e.kind];
    const sample = sampleSite.key(O.sample) !== site.key(app.state.handle) && (site !== sampleSite || e.kind === 'not-found' || app.client.read(site, O.sample)); // offer only what will load
    app.notice.replaceChildren(
      h('i', { class: 'fa-solid ' + copy[0], 'aria-hidden': 'true' }), h('h2', null, copy[1]), h('p', null, copy[2]),
      h('div', { class: 'hc-notice-actions' },
        ['not-found', 'private'].includes(e.kind)
          ? h('button', { type: 'button', class: 'jb-btn primary', onclick: app.typeName }, 'Change the username')
          : h('button', { type: 'button', class: 'jb-btn primary', onclick: () => load({ fresh: true }) }, 'Try again'),
        sample ? h('button', { type: 'button', class: 'jb-btn', onclick: () => app.go(O.sample, O.defaults.site) }, 'Show the sample card') : null));
    app.setView('notice');
  }

  /* ---------- load ---------- */
  async function load(opts) {
    if (app.running) app.running.abort();
    const mine = app.running = new AbortController();
    const current = () => app.running === mine;
    const site = app.site(), key = (handle) => site.key(handle);
    const keep = app.data && app.data.model.site === site.id && key(app.data.model.handle) === key(app.state.handle); // refreshing: leave the card up
    if (!keep) { app.data = null; app.picture = ''; }
    document.title = app.state.handle + ' | Handle Card | Jothibasu';
    app.setView('card'); app.stage.setAttribute('aria-busy', 'true');
    let year = app.loadYear(opts);
    app.ready();
    await painter.fontsFor(app.state.handle);
    if (!current()) return;
    app.draw(); app.renderStatus();
    try {
      const next = await app.client.load(site, app.state.handle, { fresh: opts && opts.fresh, signal: mine.signal });
      const face = next.model.avatar && await painter.loadAvatar(next.model.avatar).catch(() => ''); // the card falls back to the first letter
      await painter.fontsFor(JSON.stringify(next.model));
      if (!current()) return;
      app.data = next; app.picture = face || app.picture;
      if (key(next.model.handle) !== key(app.state.handle)) { app.state.handle = next.model.handle; app.save(false); } // found by name, kept by number
      if (app.state.year && next.model.since && app.state.year < next.model.since) { app.state.year = null; app.save(false); year = app.loadYear(); } // before their time
      app.arrived(); app.ready();
      app.draw({ arrive: true }); app.renderStatus();
      if (opts && opts.fresh) JB.toast(next.problem ? 'Still showing the saved copy' : 'Card updated', { type: next.problem ? 'info' : 'success' });
    } catch (e) {
      if (!current() || e.name === 'AbortError') return;
      app.data = null;
      fail(e instanceof client.ProfileError ? e : new client.ProfileError('server'));
    } finally { year.catch(() => {}).then(() => { if (current()) app.stage.removeAttribute('aria-busy'); }); }
  }
});

/* ---- js/main/address.js ---- */
/** The address, the form and the options. */
JB.module('pg.handleCard.main.address', (JB) => (app) => {
  const { link, siteList: sites } = JB.pg.handleCard;
  Object.assign(app, { save, go, showFieldError, change });

  /* ---------- address ---------- */
  function save(push) {
    try { history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + link.address(app.state)); } catch (e) { /* file:// */ }
  }
  /** Show another profile. Resolves when it is on the card. */
  function go(handle, site) {
    const next = sites.byId(site), same = next.key(handle) === app.site().key(app.state.handle);
    app.state = Object.assign({}, app.state, { handle, site });
    app.input.value = handle; app.showSite(site); showFieldError('');
    save(!same);
    return app.load();
  }

  /* ---------- form ---------- */
  app.site = () => sites.byId(app.state.site);

  /** The site of the field: its name, icon and what a username looks like there. */
  app.showSite = (id) => {
    const site = sites.byId(id);
    app.sitePick.value = site.id;
    app.sitePick.previousElementSibling.className = site.icon;
    app.input.placeholder = site.hint;
  };
  function showFieldError(msg) {
    app.fieldError.textContent = msg; app.fieldError.hidden = !msg;
    app.input.toggleAttribute('aria-invalid', !!msg);
  }
  function change(patch) {
    const engrave = patch.pattern && patch.pattern !== app.state.pattern, year = 'year' in patch && patch.year !== app.state.year;
    Object.assign(app.state, patch); save(false);
    if (year) app.loadYear();
    app.draw(engrave && { engrave }); app.renderStatus(); app.ready();
  }
});

/* ---- js/main/view.js ---- */
/** Two views of one card: full view, which a shared link opens, and the editor. */
JB.module('pg.handleCard.main.view', (JB) => (app) => {
  const { prefersReducedMotion } = JB.dom;
  Object.assign(app, { showView, openView, typeName });

  /** Match the page to `app.state.edit`. */
  function showView() { document.documentElement.classList.toggle('hc-full', !app.state.edit); }

  /** Change view. Back in the browser undoes it. Resolves when the page has changed. */
  function openView(edit) {
    if (app.state.edit === edit) return Promise.resolve();
    const change = () => { app.state = Object.assign({}, app.state, { edit }); app.save(true); showView(); app.draw(); scrollTo(0, 0); };
    if (!document.startViewTransition || prefersReducedMotion()) { change(); return Promise.resolve(); }
    const move = document.startViewTransition(change); // the card grows or shrinks into place
    move.ready.catch(() => {}); // skipped when the tab is in the background
    return move.updateCallbackDone;
  }

  /** Ready for another username, from either view. */
  function typeName() { openView(true).then(() => { app.input.focus(); app.input.select(); }); }
});

/* ---- js/main/share.js ---- */
/** Copying and downloading. */
JB.module('pg.handleCard.main.share', (JB) => (app) => {
  const { h } = JB.dom;
  const { profile, painter } = JB.pg.handleCard;
  Object.assign(app, { copyImage, savePNG });

  /* ---------- share and export ---------- */
  function confirm(btn, word) {
    const icon = btn.querySelector('i'), label = btn.querySelector('span');
    if (!btn.dataset.icon) { btn.dataset.icon = icon.className; btn.dataset.label = label.textContent; }
    icon.className = 'fa-solid fa-check'; label.textContent = word;
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { icon.className = btn.dataset.icon; label.textContent = btn.dataset.label; }, 2000);
  }
  async function copy(text, btn, done) {
    try { await navigator.clipboard.writeText(text); if (btn) confirm(btn, 'Copied'); JB.toast(done, { type: 'success' }); }
    catch (e) { app.linkBox.focus(); app.linkBox.select(); JB.toast('Your browser blocked copying. The link is selected, so copy it from there.', { type: 'error', duration: 4000 }); }
  }
  app.copyLink = () => { if (app.data) copy(app.shareUrl(), app.copyBtn, 'Link copied'); };
  app.copyText = () => copy(profile.summary(app.model(), app.site(), app.shown()) + '\n' + app.shareUrl(), null, 'Text copied');
  const png = () => painter.toPNG(app.compose(app.model()), app.picture);
  async function copyImage() {
    // handed over as a promise: Safari only allows it inside the click itself
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); confirm(app.imageBtn, 'Copied'); JB.toast('Image copied. Paste it into a post or message.', { type: 'success', duration: 3000 }); }
    catch (e) { JB.toast('Your browser blocked copying the image. Download it instead.', { type: 'error', duration: 4000 }); }
  }
  async function savePNG() {
    if (!app.data) return;
    try {
      const file = URL.createObjectURL(await png());
      h('a', { href: file, download: 'handle-card-' + app.data.model.login.replace(/[^\w.-]+/g, '-') + '.png' }).click();
      setTimeout(() => URL.revokeObjectURL(file), 10e3);
      confirm(app.pngBtn, 'Downloaded');
    } catch (e) { JB.toast('The image could not be made. Try again.', { type: 'error' }); }
  }
});

/* ---- js/main/state.js ---- */
/** Elements and state. */
JB.module('pg.handleCard.main.state', (JB) => (app) => {
  const { qs, h } = JB.dom;
  const { link, client, siteList } = JB.pg.handleCard;

  app.client = new client.Client();
  app.small = matchMedia('(max-width: 640px)');
  app.upright = matchMedia('(orientation: portrait)'); // in full view the shape follows the screen
  app.form = qs('#hc-form');
  qs('#hc-site').append(...siteList.all.map((s) => h('option', { value: s.id }, s.name)));
  app.input = qs('#hc-handle');
  app.sitePick = qs('#hc-site');
  app.fieldError = qs('#hc-error');
  app.stage = qs('#hc-stage');
  app.plate = qs('#hc-plate');
  app.card = qs('#hc-card');
  app.notice = qs('#hc-notice');
  app.status = qs('#hc-status');
  app.result = qs('#hc-result');
  app.linkBox = qs('#hc-link');
  app.profileLink = qs('#hc-profile');
  app.websiteLink = qs('#hc-website');
  const copyBtn = app.copyBtn = qs('#hc-copy');
  const pngBtn = app.pngBtn = qs('#hc-png');
  const imageBtn = app.imageBtn = qs('#hc-image');
  app.buttons = [copyBtn, pngBtn, imageBtn];
  imageBtn.hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);

  app.state = link.parse(location.search);
  app.data = null;       // { model, at, from, problem } of the card on screen
  app.parts = {};        // calendar and overview of the chosen year, as they come
  app.waiting = [];      // the ones still on their way
  app.missed = [];       // the ones that did not come
  app.still = 0;         // until when the arriving card is left alone
  app.picture = '';      // its avatar as a data address
  app.running = null;    // AbortController of the request in flight
});

/* ---- js/main/events.js ---- */
/** Wiring the page. */
JB.module('pg.handleCard.main.events', (JB) => (app) => {
  const { qs } = JB.dom;
  const { link, siteList: sites, OptionsPanel } = JB.pg.handleCard;

  window.addEventListener('popstate', () => {
    const before = app.site().key(app.state.handle), year = app.state.year;
    app.state = link.parse(location.search);
    app.input.value = app.state.handle; app.showSite(app.state.site); app.showFieldError('');
    app.showView();
    if (app.site().key(app.state.handle) !== before || !app.data) app.load(); else { if (app.state.year !== year) app.loadYear(); app.draw(); app.renderStatus(); app.ready(); }
  });
  app.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = link.readHandle(app.input.value, app.sitePick.value);
    if (r.error) { app.showFieldError(r.error); app.input.focus(); return; }
    app.input.blur();
    app.go(r.handle, r.site);
  });
  app.input.addEventListener('input', () => {
    app.showFieldError('');
    const owner = sites.owner(app.input.value.trim()); // a pasted address picks its site
    if (owner) app.showSite(owner.id);
  });
  app.sitePick.addEventListener('change', () => { app.showSite(app.sitePick.value); app.showFieldError(''); app.input.focus(); app.input.select(); });

  /* ---------- options ---------- */
  const panel = app.panel = new OptionsPanel(qs('#hc-options')).mount();
  panel.on('change', app.change);
  [app.small, app.upright].forEach((m) => m.addEventListener('change', () => app.draw()));
  qs('#hc-full').addEventListener('click', () => app.openView(false));
  qs('#hc-edit').addEventListener('click', () => app.openView(true));
  qs('#hc-own').addEventListener('click', app.typeName);
  app.copyBtn.addEventListener('click', app.copyLink);
  app.pngBtn.addEventListener('click', app.savePNG);
  app.imageBtn.addEventListener('click', app.copyImage);
  app.linkBox.addEventListener('focus', () => app.linkBox.select());
  app.linkBox.addEventListener('blur', app.showLinkEnd);
});

/* ---- js/main/start.js ---- */
/** Shortcuts and the first card. */
JB.module('pg.handleCard.main.start', (JB) => (app) => {
  const { options: O } = JB.pg.handleCard;

  /* ---------- shortcuts ---------- */
  JB.shortcuts.register({ key: '/', label: 'Type a username', run: app.typeName });
  JB.shortcuts.register({ key: 'c', label: 'Copy the link', run: app.copyLink });
  JB.shortcuts.register({ key: 'd', label: 'Download the PNG', run: app.savePNG });
  const next = (list, key) => () => { const i = list.findIndex((x) => x.id === app.state[key]); app.change({ [key]: list[(i + 1) % list.length].id }); };
  JB.shortcuts.register({ key: 't', label: 'Next finish', run: next(O.themes, 'theme') });
  JB.shortcuts.register({ key: 'p', label: 'Next pattern', run: next(O.patterns, 'pattern') });

  JB.shortcuts.register({ key: 'y', label: 'Contributions of the year before', run: () => {
    const { year } = app.panel, i = (year.selectedIndex + 1) % year.length;
    if (app.data && app.site().years) app.change({ year: Number(year.options[i].value) || null });
  } });

  JB.shortcuts.register({ key: 'f', label: 'Full view, and back', run: () => app.openView(!app.state.edit) });
  JB.shortcuts.register({ key: 'esc', label: 'Leave full view', hidden: true, when: () => !app.state.edit, run: () => app.openView(true) });

  app.input.value = app.state.handle;
  app.showSite(app.state.site);
  app.showView();
  JB.pg.handleCard.app = { load: app.load, get state() { return app.state; }, get data() { return app.data; } };
  app.load();
});

/* ---- js/main.js ---- */
/** Handle Card composition root: address -> state -> profile -> card. */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.handleCard;
  [main.render, main.year, main.load, main.address, main.view, main.share, main.state, main.events, main.start].forEach((install) => install(app));
});
