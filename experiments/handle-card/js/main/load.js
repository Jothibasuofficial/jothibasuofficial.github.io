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
