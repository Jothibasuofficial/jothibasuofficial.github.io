/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/options.js ---- */
/** Handle Card options: themes, shapes, sections and limits. Everything a link can carry is defined here. */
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

  const sections = [
    { id: 'bio', name: 'Bio and location' },
    { id: 'stats', name: 'Followers, repos, stars' },
    { id: 'languages', name: 'Languages' },
    { id: 'repos', name: 'Top repositories' },
    { id: 'activity', name: 'Activity bezel' },
  ];

  /** `fits`: the sections a shape has room for. `auto` is wide on large screens and portrait on phones. */
  const ALL = sections.map((s) => s.id);
  const layouts = [
    { id: 'auto', name: 'Fit screen', fits: ALL },
    { id: 'wide', name: 'Wide', w: 1200, h: 630, fits: ALL },
    { id: 'portrait', name: 'Portrait', w: 1080, h: 1350, fits: ALL },
    { id: 'strip', name: 'Strip', w: 1200, h: 300, fits: ['stats', 'activity'] },
  ];

  const byId = (list, id) => list.find((x) => x.id === id) || null;

  return {
    themes, layouts, sections,
    sample: 'jothibasuofficial',
    defaults: { theme: 'obsidian', layout: 'auto', hide: [] },
    theme: (id) => byId(themes, id) || themes[0],
    layout: (id) => byId(layouts, id) || layouts[0],
    cache: { ttl: 60 * 60e3, partialTtl: 5 * 60e3, keep: 7 * 24 * 60 * 60e3, max: 12 },
    columns: 30, // steps around the bezel
  };
});

/* ---- js/core/link.js ---- */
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

/* ---- js/core/profile.js ---- */
/** Profile: turns GitHub's public API answers into the small model a card needs. Pure. */
JB.module('pg.handleCard.profile', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const DAY = 864e5;

  /** 950 -> "950", 1234 -> "1.2k", 240123 -> "240k" */
  function compact(n) {
    for (const [size, unit] of [[1e6, 'M'], [1e3, 'k']]) {
      if (n >= size * 0.9995) { const v = n / size; return (v < 99.95 ? String(Math.max(1, Math.floor(v * 10) / 10)) : String(Math.round(v))) + unit; }
    }
    return String(n);
  }
  const plural = (n, one, many) => compact(n) + ' ' + (n === 1 ? one : many);

  /** Share of repositories by main language: the top three, then the rest together. */
  function languages(repos) {
    const count = new Map();
    repos.forEach((r) => { if (r.language) count.set(r.language, (count.get(r.language) || 0) + 1); });
    const list = [...count].sort((a, b) => b[1] - a[1]);
    const total = list.reduce((s, x) => s + x[1], 0);
    const top = list.slice(0, 3).map(([name, n]) => ({ name, share: n / total }));
    const rest = list.slice(3).reduce((s, x) => s + x[1], 0);
    if (rest) top.push({ name: 'Other', share: rest / total });
    return top;
  }

  /**
   * Events counted into equal steps, oldest first. GitHub returns at most 100 per request, so for a very
   * busy account the bezel covers the time those 100 events span instead of the full 30 days.
   */
  function activity(events, now) {
    const times = events.map((e) => Date.parse(e.created_at)).filter((t) => t <= now && t > now - 30 * DAY);
    const capped = events.length >= 100;
    const span = capped ? Math.max(now - Math.min(...times, now), 36e5) : 30 * DAY;
    const steps = new Array(O.columns).fill(0);
    times.forEach((t) => { steps[Math.max(0, O.columns - 1 - Math.floor((now - t) / span * O.columns))]++; });
    return { steps, total: times.length, capped, days: Math.max(1, Math.round(span / DAY)) };
  }

  function shape(user, repos, events, now) {
    const own = repos.filter((r) => !r.fork);
    const ranked = own.slice().sort((a, b) => b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
    return {
      login: user.login,
      name: (user.name || '').trim() || user.login,
      bio: (user.bio || '').replace(/\s+/g, ' ').trim(),
      place: (user.location || '').trim(),
      since: new Date(user.created_at).getUTCFullYear(),
      avatar: user.avatar_url,
      followers: user.followers,
      repos: user.public_repos,
      stars: own.reduce((s, r) => s + r.stargazers_count, 0),
      starsPartial: user.public_repos > repos.length, // only the 100 most recently updated are read
      languages: languages(own),
      top: ranked.slice(0, 3).map((r) => ({ name: r.name, stars: r.stargazers_count, language: r.language || '' })),
      activity: events ? activity(events, now) : null,
    };
  }

  const starsText = (m) => compact(m.stars) + (m.starsPartial ? '+' : '');

  function activityText(a) {
    if (!a) return 'Recent activity is not available';
    if (!a.total) return 'No public activity in the last 30 days';
    if (a.capped) return 'Last 100 public events, over ' + (a.days === 1 ? '1 day' : a.days + ' days');
    return plural(a.total, 'public event', 'public events') + ' in the last 30 days';
  }

  /** Plain text for chats and posts; also what a screen reader hears for the card. */
  function summary(m, show) {
    const on = (id) => !show || show.includes(id);
    const lines = [(m.name === m.login ? m.login : m.name + ' (@' + m.login + ')') + ' on GitHub since ' + m.since];
    if (on('bio') && m.bio) lines.push(m.bio);
    if (on('stats')) lines.push([plural(m.followers, 'follower', 'followers'), plural(m.repos, 'public repository', 'public repositories'), starsText(m) + (m.stars === 1 && !m.starsPartial ? ' star' : ' stars')].join(', '));
    if (on('languages') && m.languages.length) lines.push('Languages: ' + m.languages.map((l) => l.name + ' ' + Math.round(l.share * 100) + '%').join(', '));
    if (on('repos') && m.top.length) lines.push('Top repositories: ' + m.top.map((r) => r.name).join(', '));
    if (on('activity')) lines.push(activityText(m.activity));
    return lines.join('\n');
  }

  return { shape, languages, activity, compact, starsText, activityText, summary };
});

/* ---- js/core/github.js ---- */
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

/* ---- js/core/seal.js ---- */
/**
 * Seal: the engraved line-work around a portrait, in the manner of banknotes. The username decides the
 * pattern, so the same person always gets the same seal and different people get different ones. Pure.
 */
JB.module('pg.handleCard.seal', () => {
  const RINGS = 40, POINTS = 220, TAU = Math.PI * 2;
  const memo = new Map();

  /** Repeatable random numbers from a name (FNV-1a into mulberry32). */
  function dice(name) {
    let h = 2166136261;
    for (const c of name.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function traits(name) {
    const roll = dice(name);
    const pick = (list) => list[Math.floor(roll() * list.length)];
    return { petals: pick([5, 6, 7, 8, 9, 10, 12]), inner: pick([11, 13, 14, 16, 17, 19, 21]), twist: pick([-1, 1]) * (0.35 + roll() * 0.5), counter: 0.3 + roll() * 0.8, depth: 0.15 + roll() * 0.07, turn: roll() * TAU };
  }

  /** Closed curves between two radii around (0, 0), from the inside out, as path data. */
  function weave(name, from, to) {
    const key = [name.toLowerCase(), from.toFixed(1), to.toFixed(1)].join();
    if (memo.has(key)) return memo.get(key);
    const s = traits(name), band = to - from, out = [];
    for (let k = 0; k < RINGS; k++) {
      const t = k / (RINGS - 1), swell = Math.sin(Math.PI * t); // calm at both edges, busiest between them
      const r0 = from + band * t, a = band * s.depth * swell, b = a * 0.42;
      let d = '';
      for (let i = 0; i < POINTS; i++) {
        const th = (i / POINTS) * TAU;
        const r = r0 + a * Math.sin(s.petals * th + s.turn + t * s.twist * TAU) + b * Math.sin(s.inner * th - t * s.counter * TAU);
        d += (i ? 'L' : 'M') + (r * Math.cos(th)).toFixed(1) + ' ' + (r * Math.sin(th)).toFixed(1);
      }
      out.push(d + 'Z');
    }
    if (memo.size > 24) memo.clear();
    memo.set(key, out);
    return out;
  }

  /** One mark per step, clockwise with the newest at twelve o'clock: { d, on } around (0, 0). */
  function bezel(steps, from, to) {
    const peak = Math.max(...steps, 1), n = steps.length, marks = [];
    steps.forEach((v, i) => {
      const len = (to - from) * (v ? 0.28 + 0.72 * Math.sqrt(v / peak) : 0.12); // square root keeps quiet days visible
      for (const off of [-0.27, 0, 0.27]) { // three fine lines read as one engraved mark
        const th = ((i + 1 + off) / n) * TAU - Math.PI / 2, c = Math.cos(th), q = Math.sin(th);
        marks.push({ d: 'M' + (from * c).toFixed(1) + ' ' + (from * q).toFixed(1) + 'L' + ((from + len) * c).toFixed(1) + ' ' + ((from + len) * q).toFixed(1), on: v > 0 });
      }
    });
    return marks;
  }

  return { weave, bezel, traits };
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
      if (this.m.pending) this.nodes.push({ type: 'rect', x: left, y: y - size * 0.72, w, h: size * 0.72, r: size * 0.2, fill: this.quiet });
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
      const metal = this.foil(-R * 0.75, -R * 0.75, R * 0.75, R * 0.75);
      const line = (d, stroke, width, opacity, role) => this.nodes.push({ type: 'path', role, d, x: cx, y: cy, scale: 1, stroke, width, opacity });
      const circle = (r) => 'M' + r.toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + (-r).toFixed(1) + ' 0A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + r.toFixed(1) + ' 0Z';
      const active = this.on('activity') && this.m.activity;
      const edge = active ? 0.82 : 0.97, u = R / 200;
      const rings = seal.weave(this.m.login, R * 0.43, R * edge);
      rings.forEach((d, i) => line(d, this.m.pending ? this.t.text : metal, 0.95 * u, (this.m.pending ? 0.16 : 0.42 + 0.5 * Math.abs(Math.sin(i * 0.55))), 'weave'));
      if (active) {
        // two layers so quiet days recede behind busy ones
        const marks = seal.bezel(this.m.activity.steps, R * 0.875, R);
        [[false, 0.3], [true, 1]].forEach(([is, o]) => {
          const d = marks.filter((x) => x.on === is).map((x) => x.d).join('');
          if (d) line(d, this.m.pending ? this.t.text : metal, 2.3 * u, this.m.pending ? 0.2 : o, 'bezel');
        });
      }
      const face = R * 0.365;
      line(circle(face + 7 * u), this.m.pending ? this.t.text : metal, 1.6 * u, this.m.pending ? 0.2 : 0.95);
      this.nodes.push({ type: 'avatar', x: cx, y: cy, r: face, fill: this.m.pending ? this.quiet : fade(this.t.text, 0.12), letter: this.m.pending ? '' : this.m.login[0].toUpperCase(), ink: this.t.text });
    }
  }

  return CardSceneSeal;
});

/* ---- js/core/scene/facts.js ---- */
/** Numbers, languages and repositories. */
JB.module('pg.handleCard.parts.SceneFacts', (JB) => {
  const { compact } = JB.require('pg.handleCard.profile');
  const { fade } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneSeal = JB.require('pg.handleCard.parts.SceneSeal');

  const STAR = 'M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 18l-6.3 3.4L7 14.3l-5.2-5 7.1-.9z'; // 24 x 24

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
      const h = size * 0.45, gap = h * 0.35, room = w - gap * (this.m.languages.length - 1), y = ys[0] - size * 0.55;
      const inks = [this.t.foil[0], this.t.foil[1], this.t.foil[2], fade(this.t.text, 0.22)];
      let at = x;
      this.m.languages.forEach((l, i) => { const seg = room * l.share; this.rect(at, y, seg, h, Math.min(h / 2, seg / 2), this.m.pending ? this.quiet : inks[i]); at += seg + gap; });
      this.m.languages.slice(0, 3).forEach((l, i) => {
        const d = size * 0.56;
        if (!this.m.pending) this.rect(x, ys[i + 1] - d * 1.12, d, d, d / 2, inks[i]);
        const pw = this.say(this.percent(l), x + w, ys[i + 1], size, 500, this.t.muted, { anchor: 'end' });
        this.say(l.name, x + size * 1.15, ys[i + 1], size, 600, this.t.text, { max: w - pw - size * 2 });
      });
    }

    repoColumn(x, ys, w, size) {
      this.say(this.m.top.length ? 'Top repositories' : 'No public repositories yet', x, ys[0], size, 500, this.t.muted, { max: w });
      this.m.top.forEach((r, i) => {
        const y = ys[i + 1];
        let used = 0;
        if (r.stars) {
          used = this.say(compact(r.stars), x + w, y, size, 600, this.t.text, { anchor: 'end' });
          if (!this.m.pending) this.nodes.push({ type: 'path', d: STAR, x: x + w - used - size * 1.14, y: y - size * 0.83, scale: size / 25, fill: this.t.foil[1] });
          used += size * 1.7;
        } else if (r.language) used = this.say(r.language, x + w, y, size, 500, this.t.muted, { anchor: 'end' }) + size;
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

/* ---- js/core/scene/shapes.js ---- */
/** The three shapes. */
JB.module('pg.handleCard.parts.SceneShapes', (JB) => {
  const CardSceneFacts = JB.require('pg.handleCard.parts.SceneFacts');

  class CardSceneShapes extends CardSceneFacts {
    /* ---------- shapes ---------- */
    wide() {
      const P = 64, floor = this.details ? 454 : this.H, f = this.details ? 1 : 1.16;
      const R = this.details ? 196 : 250, cx = this.W - P - R + (this.details ? 0 : 6), cy = floor / 2 + (this.details ? 6 : 0), w = cx - R - 52 - P;
      this.medallion(cx, cy, R);

      const name = 25 * f, big = this.headlineSize(w, 104 * f), small = 20 * f, lead = 30 * f, num = 42 * f, label = 17.5 * f;
      const bio = this.on('bio') && this.m.bio ? this.wrap(this.m.bio, small, 500, w, 2) : [];
      const rows = [name * 0.74, 20 * f + big * 0.76, big * 0.24 + small * 0.9 + 10 * f + (bio.length ? (bio.length - 1) * lead : 0), bio.length ? lead + 4 * f : 0, this.stats.length ? 38 * f + num * 0.74 + label * 1.6 : 0];
      let y = (floor - rows.reduce((a, b) => a + b, 0)) / 2 + (this.details ? 6 : 0);
      this.say(this.m.name, P, y += rows[0], name, 600, this.t.text, { max: w });
      this.headline(P, y += rows[1], big);
      y += rows[2];
      bio.forEach((l, i) => this.say(l, P, y - (bio.length - 1 - i) * lead, small, 500, this.t.text));
      this.say(this.meta, P, y += rows[3], small * (bio.length ? 0.92 : 1), 500, this.t.muted, { max: w });
      if (this.stats.length) this.statRow(P, y + rows[4] - label * 1.6, w, num, label, 40 * f, 1);

      if (this.details) { this.rule(P, this.W - P, floor + 4); this.detailRow(P, [500, 529, 555, 581].map((v) => v - 2), this.W - P * 2, 18, 72); }
    }

    portrait() {
      const P = 80, w = this.W - P * 2, mid = this.W / 2;
      let floor = this.H - 84;
      if (this.details) {
        const ys = [0, 1, 2, 3].map((i) => this.H - 78 - (3 - i) * 45);
        this.detailRow(P, ys, w, 30, 64);
        floor = ys[0] - 68;
        this.rule(P, this.W - P, floor);
        floor -= 48;
      }
      if (this.stats.length) {
        const step = w / this.stats.length;
        const num = Math.min(62, ...this.stats.map(([v]) => 62 * (step - 34) / this.measure(v, 62, 700)));
        this.stats.forEach(([v, l], i) => { const x = P + step * (i + 0.5); this.say(v, x, floor - 46, num, 700, this.t.text, { anchor: 'middle' }); this.say(l, x, floor, 28, 500, this.t.muted, { anchor: 'middle', max: step - 12 }); });
        floor -= 46 + 62 * 0.74 + 40;
      }
      const big = this.headlineSize(w, 124);
      const bio = this.on('bio') && this.m.bio ? this.wrap(this.m.bio, 32, 500, w, 2) : [];
      const text = 28 + 24 + big + 30 + (bio.length ? bio.length * 45 + 6 : 0) + 24;
      const R = Math.min(330, (floor - text - 38 - 58) / 2);
      const top = 58 + (floor - 58 - text - 38 - R * 2) / 2;
      this.medallion(mid, top + R, R);
      let y = top + R * 2 + 38 + 28;
      this.say(this.m.name, mid, y, 36, 600, this.t.text, { anchor: 'middle', max: w });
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
      this.say(this.m.name, x, top + 18, 24, 600, this.t.muted, { max: w });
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
 *   build(model, { theme, layout, show }, measure) -> { w, h, base, lights, grain, nodes }
 *   measure(text, size, weight) -> width in px
 *   nodes: rect { x, y, w, h, r, fill } · text { x, y, text, size, weight, fill, anchor, track }
 *          avatar { x, y, r, fill, letter, ink } · path { d, x, y, scale, fill } or { d, x, y, stroke, width, opacity }
 *   a fill or stroke is a colour or a gradient { line: [x1, y1, x2, y2], stops: [[offset, colour], …] }
 *
 * The seal is the flexible part: it takes the room the visible sections leave.
 */
JB.module('pg.handleCard.scene', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { compact, starsText } = JB.require('pg.handleCard.profile');
  const { fade, TRACK } = JB.require('pg.handleCard.parts.SceneKit');
  const CardSceneShapes = JB.require('pg.handleCard.parts.SceneShapes');

  /** Stand-in used while loading: same layout, quiet blocks instead of words. */
  const placeholder = (login) => ({
    pending: true, login, name: 'Loading name', bio: 'Loading a short biography for this card', place: '', since: 2020,
    followers: 100, repos: 100, stars: 100, languages: [{ name: 'Language', share: 0.6 }, { name: 'Another', share: 0.3 }, { name: 'Third', share: 0.1 }],
    top: [{ name: 'first-repository', stars: 10 }, { name: 'second-one', stars: 10 }, { name: 'third-repo', stars: 10 }],
    activity: { steps: new Array(O.columns).fill(0), total: 100, days: 30 },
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
      this.stats = [];
      if (this.on('stats')) this.stats.push([compact(this.m.followers), this.m.followers === 1 ? 'Follower' : 'Followers'], [compact(this.m.repos), this.m.repos === 1 ? 'Repo' : 'Repos'], [starsText(this.m), this.m.stars === 1 && !this.m.starsPartial ? 'Star' : 'Stars']);
      if (this.on('activity') && this.m.activity) this.stats.push([compact(this.m.activity.total) + (this.m.activity.capped ? '+' : ''), 'Events, ' + (this.m.activity.capped ? this.m.activity.days : 30) + (this.m.activity.capped && this.m.activity.days === 1 ? ' day' : ' days')]);
      this.hasLanguages = this.on('languages') && this.m.languages.length > 0;
      this.hasRepos = this.on('repos');
      this.details = this.hasLanguages || this.hasRepos;

      this.meta = (this.on('bio') && this.m.place ? this.m.place + ', on' : 'On') + ' GitHub since ' + this.m.since;

      this[this.shape.id](); // wide, portrait or strip
      const reach = Math.max(this.W, this.H);
      return { w: this.W, h: this.H, base: this.t.base, grain: this.t.grain, lights: this.t.lights.map(([x, y, r, c, a]) => ({ x: x * this.W, y: y * this.H, r: r * reach, inner: fade(c, a), mid: fade(c, a * 0.42), outer: fade(c, 0) })), nodes: this.nodes };
    }
  }

  return { build, placeholder, TRACK };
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
    const at = (s) => (s.x || s.y || s.scale !== 1 ? ' transform="translate(' + n(s.x) + ' ' + n(s.y) + ')' + (s.scale === 1 ? '' : ' scale(' + n(s.scale) + ')') + '"' : '');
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
    const u = new URL(url);
    u.searchParams.set('s', '288');
    const blob = await (await fetch(u)).blob();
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

/* ---- js/ui/options-panel.js ---- */
/** Theme, shape and section controls. Emits 'change' with the part of the state that changed. */
JB.module('pg.handleCard.OptionsPanel', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { h, qs, qsa } = JB.require('dom');

  class OptionsPanel extends JB.core.Component {
    init() {
      const radio = (name, value) => h('input', { type: 'radio', name, value, class: 'jb-sr' });
      qs('#hc-themes', this.el).append(...O.themes.map((t) => h('label', { class: 'hc-theme' }, radio('hc-theme', t.id),
        h('span', { class: 'hc-swatch', 'aria-hidden': 'true', style: { '--base': t.base.join(','), '--light': t.lights[0][3], '--light2': t.lights[1][3], '--foil': t.foil.join(','), '--ink': t.text } }, h('i')), h('span', null, t.name))));
      qs('#hc-layouts', this.el).append(...O.layouts.map((l) => h('label', { class: 'hc-shape' }, radio('hc-layout', l.id),
        h('span', { class: 'hc-frame ' + l.id, 'aria-hidden': 'true' }), h('span', null, l.name))));
      qs('#hc-sections', this.el).append(...O.sections.map((s) => h('label', { class: 'hc-toggle' }, h('span', null, s.name),
        h('span', { class: 'jb-switch' }, h('input', { type: 'checkbox', name: 'hc-section', value: s.id }), h('span')))));

      this.listen(this.el, 'change', () => {
        const picked = (name) => qs('input[name="' + name + '"]:checked', this.el).value;
        this.emit('change', { theme: picked('hc-theme'), layout: picked('hc-layout'), hide: qsa('input[name="hc-section"]', this.el).filter((i) => !i.checked).map((i) => i.value) });
      });
    }

    /** Show `state`; `shape` is the layout really on screen, whose size decides which sections fit. */
    update(state, shape) {
      qsa('input[name="hc-theme"]', this.el).forEach((i) => { i.checked = i.value === state.theme; });
      qsa('input[name="hc-layout"]', this.el).forEach((i) => { i.checked = i.value === state.layout; });
      let missing = 0;
      qsa('input[name="hc-section"]', this.el).forEach((i) => {
        i.checked = !state.hide.includes(i.value);
        i.disabled = !shape.fits.includes(i.value);
        i.closest('label').classList.toggle('off', i.disabled);
        missing += i.disabled;
      });
      qs('#hc-fit', this.el).hidden = !missing;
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
  const shape = () => (app.state.layout === 'auto' ? O.layout(app.small.matches ? 'portrait' : 'wide') : O.layout(app.state.layout));
  const shown = app.shown = () => O.sections.map((s) => s.id).filter((id) => !app.state.hide.includes(id));
  const compose = app.compose = (model) => scene.build(model, { theme: O.theme(app.state.theme), layout: shape(), show: shown() }, painter.measure);
  const shareUrl = app.shareUrl = () => {
    const canonical = qs('link[rel="canonical"]').href;
    return (location.protocol === 'file:' ? canonical : location.origin + location.pathname.replace(/index\.html$/, '')) + link.query(app.state);
  };
  const clock = app.clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const minutes = app.minutes = (ms) => { const n = Math.max(1, Math.round(ms / 60e3)); return n === 1 ? '1 minute' : n < 90 ? n + ' minutes' : n < 2880 ? Math.round(n / 60) + ' hours' : Math.round(n / 1440) + ' days'; };

  /* ---------- render ---------- */
  function draw(opts) {
    const s = compose(app.data ? app.data.model : scene.placeholder(app.state.handle));
    const finish = O.theme(app.state.theme);
    app.plate.style.setProperty('--ratio', s.w / s.h);
    app.stage.style.setProperty('--light', finish.lights[0][3]);
    app.stage.style.setProperty('--light2', finish.lights[1][3]);
    app.stage.style.setProperty('--foil', finish.foil.join(','));
    app.stage.dataset.grain = finish.grain;
    app.card.innerHTML = svg(s, { label: app.data ? profile.summary(app.data.model, shown()) : 'Loading the card for ' + app.state.handle, picture: app.picture, texture: painter.texture(finish.grain).url });
    app.card.classList.toggle('loading', !app.data);
    if (opts && opts.arrive && !prefersReducedMotion()) app.card.firstChild.classList.add('arrive');
    app.panel.update(app.state, shape());
    app.linkBox.value = shareUrl();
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
    if (!app.data) { app.status.textContent = 'Loading from GitHub…'; return; }
    const age = Date.now() - app.data.at;
    const kept = 'This is a copy saved ' + minutes(age) + ' ago. ';
    const why = !app.data.problem ? '' : app.data.problem.kind === 'rate-limit' ? kept + 'GitHub’s hourly limit is used up until ' + clock(app.data.problem.resetAt) + '.' : kept + 'GitHub could not be reached.';
    const { model } = app.data;
    app.status.replaceChildren(
      h('span', { class: app.data.problem ? 'warn' : null }, why || (age < 60e3 ? 'Updated just now.' : 'Updated ' + minutes(age) + ' ago.')), ' ',
      h('button', { type: 'button', id: 'hc-refresh', onclick: () => app.load({ fresh: true }) }, 'Refresh'), ' ',
      h('a', { href: 'https://github.com/' + encodeURIComponent(model.login), target: '_blank', rel: 'noopener' }, 'Open on GitHub'), ' ',
      h('button', { type: 'button', id: 'hc-text', onclick: app.copyText }, 'Copy as text'),
      model.starsPartial && shown().includes('stats') ? h('span', { class: 'note' }, 'Stars are counted from the 100 most recently updated repositories.') : '');
  }
});

/* ---- js/main/load.js ---- */
/** Loading a profile, and what can go wrong. */
JB.module('pg.handleCard.main.load', (JB) => (app) => {
  const { h } = JB.dom;
  const { options: O, painter, github } = JB.pg.handleCard;
  Object.assign(app, { load });

  function fail(e) {
    const until = e.resetAt - Date.now();
    const copy = {
      'not-found': ['fa-user-slash', 'No GitHub account is called “' + app.state.handle + '”', 'Check the spelling, or paste the address of the profile.'],
      'rate-limit': ['fa-hourglass-half', 'GitHub’s hourly limit is used up', 'Without a sign-in, GitHub allows 60 requests an hour from one network, enough for about 20 new cards. It resets at ' + app.clock(e.resetAt) + ', in ' + app.minutes(until) + '.'],
      offline: ['fa-plug-circle-xmark', 'GitHub could not be reached', 'Check your connection, or whether a browser extension blocks api.github.com.'],
      server: ['fa-triangle-exclamation', 'GitHub returned an error', 'This is usually brief. Try again in a moment.'],
    }[e.kind];
    const sample = app.state.handle.toLowerCase() !== O.sample && (e.kind === 'not-found' || app.client.read(O.sample)); // offer only what will load
    app.notice.replaceChildren(
      h('i', { class: 'fa-solid ' + copy[0], 'aria-hidden': 'true' }), h('h2', null, copy[1]), h('p', null, copy[2]),
      h('div', { class: 'hc-notice-actions' },
        e.kind === 'not-found'
          ? h('button', { type: 'button', class: 'jb-btn primary', onclick: () => { app.input.focus(); app.input.select(); } }, 'Change the username')
          : h('button', { type: 'button', class: 'jb-btn primary', onclick: () => load({ fresh: true }) }, 'Try again'),
        sample ? h('button', { type: 'button', class: 'jb-btn', onclick: () => app.go(O.sample) }, 'Show the sample card') : null));
    app.setView('notice');
  }

  /* ---------- load ---------- */
  async function load(opts) {
    if (app.running) app.running.abort();
    const mine = app.running = new AbortController();
    const current = () => app.running === mine;
    const keep = app.data && app.data.model.login.toLowerCase() === app.state.handle.toLowerCase(); // refreshing: leave the card up
    if (!keep) { app.data = null; app.picture = ''; }
    document.title = app.state.handle + ' | Handle Card | Jothibasu';
    app.setView('card'); app.stage.setAttribute('aria-busy', 'true');
    app.buttons.forEach((b) => { b.disabled = !keep; });
    await painter.fontsFor(app.state.handle);
    if (!current()) return;
    app.draw(); app.renderStatus();
    try {
      const next = await app.client.load(app.state.handle, { fresh: opts && opts.fresh, signal: mine.signal });
      const face = await painter.loadAvatar(next.model.avatar).catch(() => ''); // the card falls back to the first letter
      await painter.fontsFor(Object.values(next.model).filter((v) => typeof v === 'string').join(' '));
      if (!current()) return;
      app.data = next; app.picture = face || app.picture;
      app.buttons.forEach((b) => { b.disabled = false; });
      app.draw({ arrive: true }); app.renderStatus();
      if (opts && opts.fresh) JB.toast(next.problem ? 'Still showing the saved copy' : 'Card updated', { type: next.problem ? 'info' : 'success' });
    } catch (e) {
      if (!current() || e.name === 'AbortError') return;
      app.data = null;
      fail(e instanceof github.GitHubError ? e : new github.GitHubError('server'));
    } finally { if (current()) app.stage.removeAttribute('aria-busy'); }
  }
});

/* ---- js/main/address.js ---- */
/** The address, the form and the options. */
JB.module('pg.handleCard.main.address', (JB) => (app) => {
  const { link } = JB.pg.handleCard;
  Object.assign(app, { go, showFieldError, change });

  /* ---------- address ---------- */
  function save(push) {
    try { history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + link.query(app.state)); } catch (e) { /* file:// */ }
  }
  function go(handle) {
    const same = handle.toLowerCase() === app.state.handle.toLowerCase();
    app.state = Object.assign({}, app.state, { handle });
    app.input.value = handle; showFieldError('');
    save(!same);
    return app.load();
  }

  /* ---------- form ---------- */
  function showFieldError(msg) {
    app.fieldError.textContent = msg; app.fieldError.hidden = !msg;
    app.input.toggleAttribute('aria-invalid', !!msg);
  }
  function change(patch) { Object.assign(app.state, patch); save(false); app.draw(); app.renderStatus(); }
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
  app.copyText = () => copy(profile.summary(app.data.model, app.shown()) + '\n' + app.shareUrl(), null, 'Text copied');
  const png = () => painter.toPNG(app.compose(app.data.model), app.picture);
  async function copyImage() {
    // handed over as a promise: Safari only allows it inside the click itself
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); confirm(app.imageBtn, 'Copied'); JB.toast('Image copied. Paste it into a post or message.', { type: 'success', duration: 3000 }); }
    catch (e) { JB.toast('Your browser blocked copying the image. Download it instead.', { type: 'error', duration: 4000 }); }
  }
  async function savePNG() {
    if (!app.data) return;
    try {
      const file = URL.createObjectURL(await png());
      h('a', { href: file, download: 'handle-card-' + app.data.model.login + '.png' }).click();
      setTimeout(() => URL.revokeObjectURL(file), 10e3);
      confirm(app.pngBtn, 'Downloaded');
    } catch (e) { JB.toast('The image could not be made. Try again.', { type: 'error' }); }
  }
});

/* ---- js/main/state.js ---- */
/** Elements and state. */
JB.module('pg.handleCard.main.state', (JB) => (app) => {
  const { qs } = JB.dom;
  const { link, github } = JB.pg.handleCard;

  app.client = new github.GitHub();
  app.small = matchMedia('(max-width: 640px)');
  app.form = qs('#hc-form');
  app.input = qs('#hc-handle');
  app.fieldError = qs('#hc-error');
  app.stage = qs('#hc-stage');
  app.plate = qs('#hc-plate');
  app.card = qs('#hc-card');
  app.notice = qs('#hc-notice');
  app.status = qs('#hc-status');
  app.result = qs('#hc-result');
  app.linkBox = qs('#hc-link');
  const copyBtn = app.copyBtn = qs('#hc-copy');
  const pngBtn = app.pngBtn = qs('#hc-png');
  const imageBtn = app.imageBtn = qs('#hc-image');
  app.buttons = [copyBtn, pngBtn, imageBtn];
  imageBtn.hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);

  app.state = link.parse(location.search);
  app.data = null;       // { model, at, from, problem } of the card on screen
  app.picture = '';      // its avatar as a data address
  app.running = null;    // AbortController of the request in flight
});

/* ---- js/main/events.js ---- */
/** Wiring the page. */
JB.module('pg.handleCard.main.events', (JB) => (app) => {
  const { qs } = JB.dom;
  const { link, OptionsPanel } = JB.pg.handleCard;

  window.addEventListener('popstate', () => {
    const before = app.state.handle;
    app.state = link.parse(location.search);
    app.input.value = app.state.handle; app.showFieldError('');
    if (app.state.handle !== before || !app.data) app.load(); else app.draw();
  });
  app.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = link.readHandle(app.input.value);
    if (r.error) { app.showFieldError(r.error); app.input.focus(); return; }
    app.input.blur();
    app.go(r.handle);
  });
  app.input.addEventListener('input', () => app.showFieldError(''));

  /* ---------- options ---------- */
  const panel = app.panel = new OptionsPanel(qs('#hc-options')).mount();
  panel.on('change', app.change);
  app.small.addEventListener('change', () => app.draw());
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
  JB.shortcuts.register({ key: '/', label: 'Type a username', run: () => { app.input.focus(); app.input.select(); } });
  JB.shortcuts.register({ key: 'c', label: 'Copy the link', run: app.copyLink });
  JB.shortcuts.register({ key: 'd', label: 'Download the PNG', run: app.savePNG });
  JB.shortcuts.register({ key: 't', label: 'Next finish', run: () => { const i = O.themes.findIndex((t) => t.id === app.state.theme); app.change({ theme: O.themes[(i + 1) % O.themes.length].id }); } });

  app.input.value = app.state.handle;
  JB.pg.handleCard.app = { load: app.load, get state() { return app.state; }, get data() { return app.data; } };
  app.load();
});

/* ---- js/main.js ---- */
/** Handle Card composition root: address -> state -> profile -> card. */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.handleCard;
  [main.render, main.load, main.address, main.share, main.state, main.events, main.start].forEach((install) => install(app));
});
