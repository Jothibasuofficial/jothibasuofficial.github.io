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
