/** Search, filters and topics. */
JB.module('home.main.events', (JB) => (app) => {
  const { qs, qsa, esc } = JB.dom;
  const catalog = JB.catalog.catalog;

  window.addEventListener('resize', app.moveThumb, { passive: true });

  /* ---------- inputs ---------- */
  app.chips.forEach((c) => c.addEventListener('click', () => app.update({ category: c.dataset.cat })));
  app.sortBtns.forEach((b) => b.addEventListener('click', () => app.update({ sort: b.dataset.sort })));
  let t = 0;
  app.input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => app.update({ query: app.input.value }), 90); });
  qs('#reset').addEventListener('click', () => { app.update({ category: 'All', query: '' }); app.input.focus(); });

  /* ---------- topic marquee (click a topic to filter) ---------- */
  const topics = [...new Set(catalog.all().flatMap((e) => e.tags))];
  const track = qs('#marquee');
  const row = topics.map((tg) => '<button type="button" tabindex="-1" data-topic="' + esc(tg) + '"><i class="fa-solid fa-hashtag" aria-hidden="true"></i>' + esc(tg) + '</button>').join('');
  track.innerHTML = row + row; // duplicated for a seamless loop
  track.addEventListener('click', (e) => {
    const b = e.target.closest('[data-topic]');
    if (!b) return;
    app.update({ query: b.dataset.topic, category: 'All' });
    qs('#playgrounds').scrollIntoView({ behavior: 'smooth' });
    JB.toast('Showing “' + b.dataset.topic + '”', { icon: 'fa-hashtag' });
  });
  qsa('[data-surprise]').forEach((b) => b.addEventListener('click', app.surprise));
});
