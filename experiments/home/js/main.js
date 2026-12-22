/**
 * Catalogue page composition root (experiments/index.html).
 * Wires pure state (CatalogView) to UI components (CardGrid, CommandPalette,
 * ContinueStrip). Each piece is independently testable; this file only connects them.
 */
(function (JB) {
  'use strict';
  JB.dom.ready(function () {
    const { qs, qsa, esc } = JB.dom;
    const catalog = JB.catalog.catalog;
    const CatalogView = JB.home.CatalogView;
    const shortcuts = JB.shortcuts;

    /* ---------- state ---------- */
    const categories = catalog.categories().map((c) => c.name);
    const view = new CatalogView(catalog.all(), CatalogView.fromQuery(location.search, categories));
    new JB.home.LabBench(qs('#lab-bench')).mount();
    const grid = new JB.home.CardGrid(qs('#grid')).mount();
    const input = qs('#q');
    const chips = qsa('#filters .jb-chip');
    const sortBtns = qsa('#sort button');

    /* ---------- render ---------- */
    function render(opts) {
      const list = view.compute();
      grid.show(list.map((e) => e.id));
      qs('#count').textContent = view.summary(list.length);
      qs('#empty').hidden = list.length > 0;
      chips.forEach((c) => { const on = c.dataset.cat === view.state.category; c.classList.toggle('active', on); c.setAttribute('aria-pressed', String(on)); });
      sortBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === view.state.sort)));
      moveThumb();
      if (input.value !== view.state.query) input.value = view.state.query;
      if (!(opts && opts.skipUrl)) history.replaceState(null, '', location.pathname + view.toQuery() + location.hash);
    }
    const update = (patch) => { if (view.set(patch)) render(); };

    /* ---------- segmented control thumb ---------- */
    const seg = qs('#sort');
    const thumb = document.createElement('span');
    thumb.className = 'jb-seg-thumb';
    seg.prepend(thumb);
    function moveThumb() {
      const on = sortBtns.find((b) => b.dataset.sort === view.state.sort) || sortBtns[0];
      thumb.style.width = on.offsetWidth + 'px';
      thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
    }
    window.addEventListener('resize', moveThumb, { passive: true });

    /* ---------- inputs ---------- */
    chips.forEach((c) => c.addEventListener('click', () => update({ category: c.dataset.cat })));
    sortBtns.forEach((b) => b.addEventListener('click', () => update({ sort: b.dataset.sort })));
    let t = 0;
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => update({ query: input.value }), 90); });
    qs('#reset').addEventListener('click', () => { update({ category: 'All', query: '' }); input.focus(); });

    /* ---------- topic marquee (click a topic to filter) ---------- */
    const topics = [...new Set(catalog.all().flatMap((e) => e.tags))];
    const track = qs('#marquee');
    const row = topics.map((tg) => '<button type="button" tabindex="-1" data-topic="' + esc(tg) + '"><i class="fa-solid fa-hashtag" aria-hidden="true"></i>' + esc(tg) + '</button>').join('');
    track.innerHTML = row + row; // duplicated for a seamless loop
    track.addEventListener('click', (e) => {
      const b = e.target.closest('[data-topic]');
      if (!b) return;
      update({ query: b.dataset.topic, category: 'All' });
      qs('#playgrounds').scrollIntoView({ behavior: 'smooth' });
      JB.toast('Showing “' + b.dataset.topic + '”', { icon: 'fa-hashtag' });
    });

    /* ---------- surprise me ---------- */
    let spinning = false;
    function surprise() {
      if (spinning) return;
      const live = catalog.live();
      const pick = live[Math.floor(Math.random() * live.length)];
      update({ category: 'All', query: '' });
      qs('#playgrounds').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (JB.dom.prefersReducedMotion()) { location.href = pick.path; return; }
      spinning = true;
      let i = 0;
      const hops = 9 + Math.floor(Math.random() * 4);
      (function hop() {
        const target = i < hops ? live[(live.indexOf(pick) + hops - i) % live.length] : pick;
        grid.pulse(target.id);
        if (i++ < hops) setTimeout(hop, 70 + i * 18);
        else {
          JB.toast('Opening ' + pick.name + '…', { icon: 'fa-shuffle' });
          setTimeout(() => { location.href = pick.path; }, 650);
        }
      })();
    }
    qs('[data-surprise]').addEventListener('click', surprise);

    /* ---------- course progress, continue strip, visited marks ---------- */
    const courses = new JB.home.CourseCards(qs('#grid')).mount();
    const cont = new JB.home.ContinueStrip(qs('#continue'), { catalog, visits: JB.visits, courses }).mount();
    courses.on('change', () => cont.render());
    grid.markVisited(Object.keys(JB.visits.all()));
    cont.on('cleared', () => { qsa('.pg-visited').forEach((b) => b.remove()); JB.toast('History cleared', { type: 'success' }); });

    /* ---------- command palette ---------- */
    const commands = () => catalog.live().map((e) => ({ group: 'Playgrounds', title: e.name, sub: e.category, keywords: e.tags.join(' '), icon: e.icon, color: e.color, run: () => { location.href = e.path; } }))
      .concat([
        { group: 'Actions', title: 'Surprise me', sub: 'Open a random playground', icon: 'fa-shuffle', run: surprise },
        { group: 'Actions', title: 'Toggle dark mode', sub: 'Shift + D', icon: 'fa-circle-half-stroke', run: () => JB.theme.toggle() },
        { group: 'Actions', title: 'Clear filters', icon: 'fa-filter-circle-xmark', run: () => update({ category: 'All', query: '', sort: 'featured' }) },
        { group: 'Go to', title: 'Portfolio home', sub: 'jothibasuofficial.github.io', icon: 'fa-house', run: () => { location.href = '../index.html'; } },
        { group: 'Go to', title: 'macOS desktop view', icon: 'fa-desktop', run: () => { location.href = 'os-portfolio/index.html'; } },
      ]);
    const palette = new JB.home.CommandPalette(null, { commands }).mount();
    qsa('[data-open-palette]').forEach((b) => b.addEventListener('click', () => palette.open()));
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    qsa('[data-mod-key]').forEach((k) => { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });

    /* ---------- shortcuts ---------- */
    shortcuts.register({ key: '/', label: 'Search playgrounds', run: () => { input.focus(); input.select(); } });
    shortcuts.register({ key: 'mod+k', label: 'Jump to… (command palette)', allowInInputs: true, run: () => palette.toggle() });
    shortcuts.register({ key: 'shift+s', label: 'Surprise me', run: surprise });
    shortcuts.register({ key: 'shift+d', label: 'Toggle dark mode', group: 'General', run: () => JB.theme.toggle() });
    shortcuts.register({ key: 'escape', label: 'Clear search', allowInInputs: true, when: () => document.activeElement === input, run: () => { if (input.value) update({ query: '' }); else input.blur(); } });
    qsa('[data-shortcuts]').forEach((b) => b.addEventListener('click', () => shortcuts.toggleHelp()));

    /* ---------- go ---------- */
    qs('#year').textContent = new Date().getFullYear();
    render({ skipUrl: !location.search });
    window.addEventListener('popstate', () => { view.set(CatalogView.fromQuery(location.search, categories)); render({ skipUrl: true }); });
    JB.home.app = { view, grid, courses, palette, render, update, surprise };
  });
})(globalThis.JB);
