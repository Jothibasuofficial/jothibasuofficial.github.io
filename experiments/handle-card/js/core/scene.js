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
