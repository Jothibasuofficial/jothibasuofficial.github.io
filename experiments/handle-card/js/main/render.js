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
