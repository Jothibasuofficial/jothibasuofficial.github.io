/** Shared by the unit tests of handle-card. */
const JB = require('../../tests/helpers/jb').load('handle-card');

const { options: O, siteList: sites, link, profile, client, seal, scene, svg } = JB.pg.handleCard;
const NOW = Date.parse('2026-12-23T12:00:00Z');
const ago = (days) => new Date(NOW - days * 864e5).toISOString();
const USER = { login: 'Mira', name: 'Mira S', bio: 'Compilers.\n And <b>parsers</b>', location: 'Copenhagen', followers: 24013, public_repos: 4, created_at: '2011-01-20T10:00:00Z', avatar_url: 'https://avatars.githubusercontent.com/u/2' };
const repo = (name, language, stars, fork) => ({ name, language, stargazers_count: stars, pushed_at: ago(1), fork: !!fork });
const REPOS = [repo('tiny', 'Zig', 8), repo('big', 'Rust', 1200), repo('forked', 'C', 99999, true), repo('other', 'Rust', 0)];
const EVENTS = [0.1, 0.2, 5, 29.9].map((d) => ({ created_at: ago(d) }));
const DAYS = { total: { lastYear: 1234, 2024: 2465 }, contributions: [[400, 9, 4], [364, 2, 1], [1, 5, 2], [0, 12, 4]].map(([d, count, level]) => ({ date: ago(d).slice(0, 10), count, level })) };
const PAGE = '<div class="js-activity-overview-graph-container" data-percentages="{&quot;Commits&quot;:62,&quot;Code review&quot;:38,&quot;Pull requests&quot;:0,&quot;Issues&quot;:0}"></div>'; // jothibasu-smartaudit on 24 December 2026
const github = sites.byId('github');
const shape = (...a) => github.shape(...a);
const YEAR = JB.pg.handleCard.year;
const calendar = YEAR.calendar(DAYS.contributions.map((d) => ({ at: Date.parse(d.date), n: d.count, level: d.level })), NOW, { total: 1234 });
const overview = YEAR.overview({ Commits: 62, 'Code review': 38 });
const model = () => ({ ...shape(USER, REPOS, EVENTS, NOW), calendar, overview });

/* ---------------------------------------------------------------- client */
function setup(answers) {
  const mem = new Map(), calls = [];
  const store = new JB.core.Store('t', { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) });
  const clock = { t: NOW };
  const reply = (status, body, headers) => ({ ok: status === 200, status, json: async () => body, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)), headers: { get: (k) => (headers || {})[k] || null } });
  const make = (fetch) => new client.Client({ fetch, store, now: () => clock.t });
  const world = Object.assign({ user: () => reply(200, USER), repos: () => reply(200, REPOS), events: () => reply(200, EVENTS), days: () => reply(200, DAYS), page: () => reply(200, PAGE) }, answers);
  const fetch = async (url) => { calls.push(url); return url.includes('r.jina.ai') ? world.page() : url.includes('jogruber') ? world.days() : url.includes('/repos') ? world.repos() : url.includes('/events') ? world.events() : world.user(); };
  const it = make(fetch);
  return { client: it, load: (name, o) => it.load(github, name, o), year: async (name, y, o) => { const got = {}; await it.year(github, name, y, o, (id, part) => { got[id] = part; }); return got; }, read: (name) => it.read(github, name), make, store, calls, clock, world, reply };
}

/* ---------------------------------------------------------------- scene */
const measure = (text, size, weight) => Array.from(text).length * size * (weight > 600 ? 0.6 : 0.55);
const all = O.sections.map((s) => s.id);
const layouts = O.layouts.filter((l) => l.w);
const draw = (m, layout, show, theme, pattern) => scene.build(m, { theme: theme || O.themes[0], pattern: pattern || O.defaults.pattern, layout, show: show || all }, measure);
const span = (n) => { const w = measure(n.text, n.size, n.weight) + (n.track || 0) * n.size * n.text.length; return n.anchor === 'end' ? [n.x - w, n.x] : n.anchor === 'middle' ? [n.x - w / 2, n.x + w / 2] : [n.x, n.x + w]; };

const PEOPLE = {
  usual: model(),
  empty: shape({ ...USER, name: null, bio: null, location: null, public_repos: 0, followers: 0 }, [], [], NOW),
  long: { ...shape({ ...USER, login: 'w'.repeat(39), name: 'An Extraordinarily Long Display Name '.repeat(3), bio: 'word '.repeat(80), location: 'Llanfairpwllgwyngyll '.repeat(4), followers: 999400, public_repos: 9000 },
    Array.from({ length: 100 }, (_, i) => repo('repository-with-a-really-long-name-' + i, 'Language' + i % 7, 99900)), null, NOW), calendar: { ...calendar, total: 1234567 }, overview },
};

module.exports = { JB, O, sites, github, shape, link, profile, seal, scene, svg, NOW, ago, USER, REPOS, EVENTS, DAYS, PAGE, model, setup, all, layouts, draw, span, PEOPLE };
