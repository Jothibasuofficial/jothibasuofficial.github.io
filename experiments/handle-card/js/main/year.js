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
