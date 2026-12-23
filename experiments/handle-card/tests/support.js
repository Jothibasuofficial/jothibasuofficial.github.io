/** Shared by the unit tests of handle-card. */
const JB = require('../../tests/helpers/jb').load('handle-card');

const { options: O, siteList: sites, link, profile, client, seal, scene, svg } = JB.pg.handleCard;
const NOW = Date.parse('2026-12-23T12:00:00Z');
const ago = (days) => new Date(NOW - days * 864e5).toISOString();
const USER = { login: 'Mira', name: 'Mira S', bio: 'Compilers.\n And <b>parsers</b>', location: 'Copenhagen', followers: 24013, public_repos: 4, created_at: '2011-01-20T10:00:00Z', avatar_url: 'https://avatars.githubusercontent.com/u/2' };
const repo = (name, language, stars, fork) => ({ name, language, stargazers_count: stars, pushed_at: ago(1), fork: !!fork });
const REPOS = [repo('tiny', 'Zig', 8), repo('big', 'Rust', 1200), repo('forked', 'C', 99999, true), repo('other', 'Rust', 0)];
const EVENTS = [0.1, 0.2, 5, 29.9].map((d) => ({ created_at: ago(d) }));
const github = sites.byId('github');
const shape = (...a) => github.shape(...a);
const model = () => shape(USER, REPOS, EVENTS, NOW);

/* ---------------------------------------------------------------- client */
function setup(answers) {
  const mem = new Map(), calls = [];
  const store = new JB.core.Store('t', { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) });
  const clock = { t: NOW };
  const reply = (status, body, headers) => ({ ok: status === 200, status, json: async () => body, headers: { get: (k) => (headers || {})[k] || null } });
  const make = (fetch) => new client.Client({ fetch, store, now: () => clock.t });
  const world = Object.assign({ user: () => reply(200, USER), repos: () => reply(200, REPOS), events: () => reply(200, EVENTS) }, answers);
  const fetch = async (url) => { calls.push(url); return url.includes('/repos') ? world.repos() : url.includes('/events') ? world.events() : world.user(); };
  const it = make(fetch);
  return { client: it, load: (name, o) => it.load(github, name, o), read: (name) => it.read(github, name), make, store, calls, clock, world, reply };
}

/* ---------------------------------------------------------------- scene */
const measure = (text, size, weight) => Array.from(text).length * size * (weight > 600 ? 0.6 : 0.55);
const all = O.sections.map((s) => s.id);
const layouts = O.layouts.filter((l) => l.w);
const draw = (m, layout, show, theme, pattern) => scene.build(m, { theme: theme || O.themes[0], pattern: pattern || 'banknote', layout, show: show || all }, measure);
const span = (n) => { const w = measure(n.text, n.size, n.weight) + (n.track || 0) * n.size * n.text.length; return n.anchor === 'end' ? [n.x - w, n.x] : n.anchor === 'middle' ? [n.x - w / 2, n.x + w / 2] : [n.x, n.x + w]; };

const PEOPLE = {
  usual: model(),
  empty: shape({ ...USER, name: null, bio: null, location: null, public_repos: 0, followers: 0 }, [], [], NOW),
  long: shape({ ...USER, login: 'w'.repeat(39), name: 'An Extraordinarily Long Display Name '.repeat(3), bio: 'word '.repeat(80), location: 'Llanfairpwllgwyngyll '.repeat(4), followers: 999400, public_repos: 9000 },
    Array.from({ length: 100 }, (_, i) => repo('repository-with-a-really-long-name-' + i, 'Language' + i % 7, 99900)), null, NOW),
};

module.exports = { O, sites, github, shape, link, profile, seal, scene, svg, NOW, ago, USER, REPOS, EVENTS, model, setup, all, layouts, draw, span, PEOPLE };
