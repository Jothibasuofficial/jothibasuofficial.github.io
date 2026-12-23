/** Opening a random playground. */
JB.module('home.main.surprise', (JB) => (app) => {
  const { qs } = JB.dom;
  const catalog = JB.catalog.catalog;
  Object.assign(app, { surprise });

  /* ---------- surprise me ---------- */
  let spinning = false;
  function surprise() {
    if (spinning) return;
    const live = catalog.live();
    const pick = live[Math.floor(Math.random() * live.length)];
    app.update({ category: 'All', query: '' });
    qs('#playgrounds').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (JB.dom.prefersReducedMotion()) { location.href = pick.path; return; }
    spinning = true;
    let i = 0;
    const hops = 9 + Math.floor(Math.random() * 4);
    (function hop() {
      const target = i < hops ? live[(live.indexOf(pick) + hops - i) % live.length] : pick;
      app.grid.pulse(target.id);
      if (i++ < hops) setTimeout(hop, 70 + i * 18);
      else {
        JB.toast('Opening ' + pick.name + '…', { icon: 'fa-shuffle' });
        setTimeout(() => { location.href = pick.path; }, 650);
      }
    })();
  }
});
