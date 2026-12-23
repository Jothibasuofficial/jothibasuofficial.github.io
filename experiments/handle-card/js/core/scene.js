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
