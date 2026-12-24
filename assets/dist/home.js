/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */

/* ---- src/home/js/page.js ---- */
function switchView(v) {
  try { localStorage.setItem('jb-view', v); } catch (e) {}
  if (v === 'os') window.location.href = 'experiments/os-portfolio/index.html';
}
const htmlEl = document.documentElement;
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themeIcon = document.getElementById('theme-icon');
const yearSpan = document.getElementById('year');
yearSpan.textContent = new Date().getFullYear();

/* ---- src/home/js/layouts.js ---- */
// LAYOUTS: visitors choose cards or a list for the projects and for the articles. Each section remembers its own choice.
// A <div class="layout-switch" data-for="id"> becomes the switch for the element with that id. The looks are in css/layouts.css.
const LAYOUTS = { cards: ['Cards', 'fa-table-cells-large'], list: ['List', 'fa-list'] };
const LIST_SIZES = '(max-width: 767px) 96px, 220px'; // how wide the pictures of a list are shown; cards keep their own

/** Call after the layout or the items change: fetches pictures of the right size. */
function relayout(root) {
  root.querySelectorAll('img[srcset]').forEach(img => { img.dataset.sizes = img.dataset.sizes || img.sizes; img.sizes = root.dataset.layout === 'list' ? LIST_SIZES : img.dataset.sizes; });
}

function initLayouts(box) {
  const root = document.getElementById(box.dataset.for), key = 'jb-layout-' + box.dataset.for;
  box.setAttribute('role', 'group'); box.setAttribute('aria-label', box.dataset.label);
  box.innerHTML = Object.entries(LAYOUTS).map(([id, [name, icon]]) => `<button type="button" data-id="${id}" aria-label="${name}" title="${name} view"><i class="fa-solid ${icon}"></i></button>`).join('');

  function show(id) {
    root.classList.add('relayout'); // no half-way transitions while everything moves
    root.dataset.layout = id;
    box.querySelectorAll('[data-id]').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    relayout(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('relayout')));
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.id === root.dataset.layout) return;
    show(b.dataset.id);
    try { localStorage.setItem(key, b.dataset.id); } catch (e) {}
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) root.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  });

  let saved = null;
  try { saved = localStorage.getItem(key); } catch (e) {}
  show(LAYOUTS[saved] ? saved : 'cards');
}
document.querySelectorAll('.layout-switch').forEach(initLayouts);

/* ---- src/home/js/projects.js ---- */
// ===== PROJECTS + CASE STUDY (data: assets/js/projects/) =====
const P = PROJECT_CATALOG;
const byId = id => P.find(p => p.id === id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON_LEGACY = { 'React Native': 'react-native', 'Angular': 'angular', 'Node.js': 'nodejs', 'MySQL': 'mysql', 'MongoDB': 'mongodb', 'Redis': 'redis', 'Docker': 'docker', 'Kubernetes': 'kubernets', 'Google Cloud': 'google-cloud', 'AWS': 'aws', 'DigitalOcean': 'digitalocean', 'HTML5': 'html', 'CSS3': 'css', 'Bootstrap': 'bootstrap', 'jQuery': 'jquery', 'JavaScript': 'javascript', 'Java': 'java', 'Photoshop': 'photoshop', 'Illustrator': 'illustrator', 'Sketch': 'sketch', 'After Effects': 'after-effects', 'WebRTC': 'webrtc' };
const techsOf = p => [].concat(...Object.values(p.stack));
const usage = t => P.filter(p => techsOf(p).includes(t)).length;
const view = { domain: 'All', tech: null, q: '' };
const DOM_ICON = { All: 'fa-border-all', Finance: 'fa-chart-line', Healthcare: 'fa-heart-pulse', 'Event Management': 'fa-ticket', Fintech: 'fa-building-columns', 'Web Development': 'fa-code', Education: 'fa-graduation-cap' };
const KIND_ICON = { SaaS: 'fa-cloud', Mobile: 'fa-mobile-screen-button', Web: 'fa-globe' };
const haystack = p => [p.name, p.category, p.summary, p.domain, p.platform, p.keywords.join(' '), techsOf(p).join(' ')].join(' ').toLowerCase();

// Right-sized WebP copies made by tools/build.mjs. A new image without copies yet falls back to the original.
const pic = (src, sizes) => `<img src="${webImage(src, 960)}" srcset="${webImage(src, 480)} 480w, ${webImage(src, 960)} 960w" sizes="${sizes}" data-src="${src}"${/\.gif$/.test(src) ? ` data-live="${webImage(src, "live")}"` : ""} alt="" loading="lazy" decoding="async" onerror="picFail(this)">`;
function picFail(img) { img.onerror = null; img.removeAttribute('srcset'); img.src = img.dataset.src; }

// GIFs start as a still frame; the animation is fetched once the picture is really on screen.
const liveObs = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const img = e.target; liveObs.unobserve(img);
  const next = new Image(); next.onload = () => { img.removeAttribute('srcset'); img.src = next.src; }; next.src = img.dataset.live;
}), { threshold: .5 });
function goLive(root) { if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) root.querySelectorAll('img[data-live]').forEach(i => liveObs.observe(i)); }
goLive(document);

// --- Project grid ---
function renderProjects() {
  const list = P.filter(p => (view.domain === 'All' || p.domain === view.domain) && (!view.tech || techsOf(p).includes(view.tech)) && (!view.q || view.q.toLowerCase().split(/\s+/).every(w => haystack(p).includes(w))));
  const grid = document.getElementById('project-grid');
  grid.innerHTML = list.map((p, i) => `
    <button type="button" class="theme-card brand-glow pcard group" style="animation-delay:${i * 70}ms" onclick="openCaseStudy('${p.id}')" aria-label="Open case study: ${esc(p.name)}">
      <div class="cover">${pic(p.cover, "(max-width: 767px) 88vw, 380px")}<span class="kind"><i class="fa-solid ${KIND_ICON[p.kind] || 'fa-cube'}"></i> ${esc(p.kind)}</span></div>
      <h3>${esc(p.name)}</h3>
      <div class="cat">${esc(p.category)}</div>
      <p class="sum">${esc(p.summary)}</p>
      <div class="mini"><span><i class="fa-solid ${DOM_ICON[p.domain] || 'fa-tag'}"></i> ${esc(p.domain)}</span>${p.keywords.slice(0, 2).map(k => `<span>${esc(k)}</span>`).join('')}</div>
      <span class="go">Read case study <i class="fa-solid fa-arrow-right-long"></i></span>
    </button>`).join('');
  relayout(grid);
  document.getElementById('proj-count').textContent = `${list.length} of ${P.length} projects` + (view.tech ? ` using ${view.tech}` : '') + (view.q ? ` matching “${view.q}”` : '');
  const pill = document.getElementById('tech-pill');
  pill.hidden = !view.tech;
  pill.innerHTML = view.tech ? `<i class="fa-solid fa-filter"></i> ${esc(view.tech)} <i class="fa-solid fa-xmark"></i>` : '';
  document.querySelectorAll('#proj-filters .chip').forEach(c => { const on = c.dataset.d === view.domain; c.classList.toggle('active', on); c.setAttribute('aria-pressed', on); });
}

/* ---- src/home/js/project-filters.js ---- */
(function initFilters() {
  const domains = ['All', ...new Set(P.map(p => p.domain))];
  const box = document.getElementById('proj-filters');
  box.innerHTML = domains.map(d => `<button type="button" class="chip" data-d="${esc(d)}"><i class="fa-solid ${DOM_ICON[d] || 'fa-tag'}"></i> ${esc(d)}</button>`).join('');
  document.getElementById('proj-q').addEventListener('input', e => { view.q = e.target.value.trim(); renderProjects(); });
  box.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { view.domain = b.dataset.d; renderProjects(); } });
  document.getElementById('tech-pill').addEventListener('click', () => { view.tech = null; renderProjects(); });
  renderProjects();
})();

// Structured data for search engines (built from the catalogue)
(function () {
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Production ecosystems by Jothibasu', itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': p.mobile ? 'MobileApplication' : 'SoftwareApplication', name: p.name, description: p.summary, applicationCategory: p.domain, operatingSystem: p.platform, keywords: p.keywords.join(', '), url: location.origin + location.pathname + '#project/' + p.id } })) };
  const el = document.createElement('script'); el.type = 'application/ld+json'; el.textContent = JSON.stringify(ld); document.head.appendChild(el);
})();

/* ---- src/home/js/case-study-markup.js ---- */
// --- Case study modal ---
const modal = document.getElementById('case-study-modal');
const scroller = document.getElementById('modal-inner');
const content = document.getElementById('modal-content');
let curId = null, lastFocus = null, spyObs = null, lbIdx = 0, lbImgs = [];
const SECTIONS = [['cs-overview', 'Overview', 'fa-circle-info'], ['cs-caps', 'Capabilities', 'fa-list-check'], ['cs-eng', 'Engineering', 'fa-gears'], ['cs-stack', 'Stack', 'fa-layer-group'], ['cs-shots', 'Screens', 'fa-image']];

const TECH_NAMES = [...new Set([].concat(...P.map(techsOf)))].sort((a, b) => b.length - a.length);
const techIn = { icon: techIcon, find: s => TECH_NAMES.filter(n => { const re = new RegExp('(^|[^\\w])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w])', 'i'), hit = re.test(s); if (hit) s = s.replace(re, '$1'); return hit; }).slice(0, 4) };
function techIcon(t) { const src = techLogo(t); return src ? `<img src="${src}"${TECH_META[t].ink ? ' class="ink"' : ''} alt="" loading="lazy" decoding="async">` : `<span class="mono">${esc(t.charAt(0))}</span>`; }
function techChip(t) {
  const n = usage(t);
  return `<button type="button" class="tech" data-tech="${esc(t)}" title="${n} project${n > 1 ? 's' : ''} use${n > 1 ? '' : 's'} ${esc(t)}. Click to filter.">${techIcon(t)}${esc(t)}${n > 1 ? `<small>×${n}</small>` : ''}</button>`;
}
// Projects are alike when they are built alike: design apps and everyday tools say nothing about that.
const coreTechs = p => [].concat(...Object.entries(p.stack).filter(([layer]) => !['Design', 'Services', 'Tools'].includes(layer)).map(([, list]) => list));
function related(p) {
  const mine = coreTechs(p);
  return P.filter(q => q.id !== p.id).map(q => {
    const shared = coreTechs(q).filter(t => mine.includes(t));
    return { q, shared, score: shared.length * 2 + (q.domain === p.domain ? 4 : 0) + (q.kind === p.kind ? 1 : 0) };
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}
function toast(msg) { const t = document.getElementById('cs-toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800); }

function caseHTML(p, i) {
  const prev = P[(i - 1 + P.length) % P.length], next = P[(i + 1) % P.length];
  const rel = related(p);
  const mail = `mailto:jothibasuofficial@gmail.com?subject=${encodeURIComponent('Discussing ' + p.name)}&body=${encodeURIComponent('Hi Jothibasu,\n\nI read the ' + p.name + ' case study and would like to talk about ')}`;
  const stage = `<div class="cs-stage story" style="--pc:${p.color}" role="img" aria-label="Animated story of ${esc(p.name)}">${storyArt(p)}</div>`;
  return `
  <header id="cs-top">
    <div class="cs-kick"><span><i class="fa-solid ${DOM_ICON[p.domain] || 'fa-tag'}"></i> ${esc(p.domain)}</span><span><i class="fa-solid ${KIND_ICON[p.kind] || 'fa-cube'}"></i> ${esc(p.kind)}</span><span><i class="fa-solid ${p.mobile ? 'fa-mobile-screen' : 'fa-display'}"></i> ${esc(p.platform)}</span></div>
    <h2 class="cs-h1" id="cs-title">${esc(p.name)}</h2>
    <p class="cs-tag">${esc(p.tagline)}</p>
    <div class="cs-cta">
      ${p.link ? `<a class="primary" href="${p.link}" target="_blank" rel="noopener"><i class="${/play\.google/.test(p.link) ? 'fa-brands fa-google-play' : 'fa-solid fa-arrow-up-right-from-square'}"></i> ${esc(p.linkLabel)}</a>` : ''}
      ${p.altLink ? `<a href="${p.altLink}" target="_blank" rel="noopener"><i class="fa-brands fa-apple"></i> ${esc(p.altLabel)}</a>` : ''}
      ${p.demo ? `<a href="${p.demo}" target="_blank" rel="noopener"><i class="fa-brands fa-youtube"></i> Watch demo</a>` : ''}
      <a href="${mail}"><i class="fa-regular fa-comments"></i> Discuss this project</a>
    </div>
    ${stage}
  </header>
  <div class="cs-grid">
    <div>
      <section class="cs-sec" id="cs-overview"><h2><i class="fa-solid fa-circle-info"></i> Overview</h2>
        <p class="cs-lead">${esc(p.summary)}</p>
        <ul class="cs-own">${p.responsibilities.map(r => `<li><i class="fa-solid fa-circle"></i><span>${esc(r)}</span></li>`).join('')}</ul>
        <div class="cs-kw" aria-label="Keywords">${p.keywords.map(k => `<button type="button" data-kw="${esc(k)}"><i class="fa-solid fa-hashtag"></i>${esc(k)}</button>`).join('')}</div>
      </section>
      <section class="cs-sec" id="cs-caps"><h2><i class="fa-solid fa-list-check"></i> Capabilities</h2>
        ${CaseSections.caps(p, esc)}
      </section>
      <section class="cs-sec" id="cs-eng"><h2><i class="fa-solid fa-gears"></i> Engineering highlights</h2>
        ${CaseSections.eng(p, esc, techIn)}
      </section>
      <section class="cs-sec" id="cs-stack"><h2><i class="fa-solid fa-layer-group"></i> Technology stack</h2>
        <div class="cs-stack">${Object.entries(p.stack).map(([k, v]) => `<div class="cs-layer"><h3>${esc(k)}</h3><div class="cs-tech">${v.map(techChip).join('')}</div></div>`).join('')}</div>
        <p class="cs-hint"><i class="fa-solid fa-wand-magic-sparkles"></i> Tap any technology to see every project built with it.</p>
      </section>
      <section class="cs-sec" id="cs-shots"><h2><i class="fa-solid fa-image"></i> Screens</h2>
        <div class="cs-shots ${p.mobile ? 'mob' : ''}">${p.images.map((im, k) => `<button type="button" data-lb="${k}" aria-label="View screenshot ${k + 1}">${pic(im, "(max-width: 640px) 90vw, 260px")}</button>`).join('')}</div>
      </section>
    </div>
    <aside class="cs-side">
      <h3>At a glance</h3>
      <ul class="cs-facts">
        <li><span><i class="fa-solid fa-user-tie"></i> Role</span><span>${esc(p.role).replace(/-/g, '\u2011')}</span></li>
        <li><span><i class="fa-solid ${DOM_ICON[p.domain] || 'fa-tag'}"></i> Domain</span><span>${esc(p.domain)}</span></li>
        <li><span><i class="fa-solid ${p.mobile ? 'fa-mobile-screen' : 'fa-display'}"></i> Platform</span><span>${esc(p.platform)}</span></li>
        <li><span><i class="fa-solid ${KIND_ICON[p.kind] || 'fa-cube'}"></i> Type</span><span>${esc(p.kind)}</span></li>
        <li><span><i class="fa-solid fa-microchip"></i> Technologies</span><span>${techsOf(p).length}</span></li>
      </ul>
      <div class="cs-cta">
        ${p.link ? `<a class="primary" href="${p.link}" target="_blank" rel="noopener">${esc(p.linkLabel)} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
        <a href="${mail}">Discuss this project</a>
      </div>
    </aside>
  </div>
  <section class="cs-sec" style="margin-top:2rem"><h2><i class="fa-solid fa-compass"></i> You might also explore</h2>
    <div class="cs-rel">${rel.map(r => `<button type="button" data-open="${r.q.id}">${pic(r.q.cover, "(max-width: 960px) 88vw, 340px")}<b>${esc(r.q.name)}</b><span>${esc(r.q.tagline)}</span><em>${r.shared.length ? 'Shares ' + esc(r.shared.slice(0, 3).join(', ')) : esc(r.q.domain)}</em></button>`).join('')}</div>
  </section>
  <div class="cs-pn">
    <button type="button" data-open="${prev.id}"><small>← Previous</small><b>${esc(prev.name)}</b></button>
    <button type="button" data-open="${next.id}"><small>Next →</small><b>${esc(next.name)}</b></button>
  </div>`;
}

/* ---- src/home/js/case-study.js ---- */
// The drawings and case-study styles load when the projects come near, or when a card is hovered, focused or touched.
let caseFiles = null;
function loadCase() {
  const add = (tag, attrs) => new Promise((ok, no) => { const el = Object.assign(document.createElement(tag), attrs); el.onload = ok; el.onerror = () => { el.remove(); no(new Error('Could not load ' + (attrs.src || attrs.href))); }; document.head.appendChild(el); });
  return caseFiles || (caseFiles = Promise.all([add('link', { rel: 'stylesheet', href: 'assets/dist/case-study.css' }), ...['story-art', 'case-study'].map(f => add('script', { src: `assets/dist/${f}.js` }))]).then(() => { caseFiles.ready = true; }, e => { caseFiles = null; throw e; }));
}
const warmCase = () => loadCase().catch(() => {});
(function () {
  const grid = document.getElementById('project-grid');
  ['pointerover', 'focusin', 'touchstart'].forEach(ev => grid.addEventListener(ev, warmCase, { passive: true, once: true }));
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); (window.requestIdleCallback || setTimeout)(warmCase); } }, { rootMargin: '300px' }).observe(grid);
})();

let wanted = null;
function openCaseStudy(id, fromHistory) {
  const i = P.findIndex(p => p.id === id); if (i < 0) return;
  if (!caseFiles || !caseFiles.ready) {
    const card = document.querySelector(`.pcard[onclick*="'${id}'"]`); if (card) card.classList.add('wait');
    wanted = id;
    loadCase().then(() => { if (wanted === id) openCaseStudy(id, fromHistory); }, () => toast('Could not load. Please try again.')).finally(() => { if (card) card.classList.remove('wait'); });
    return;
  }
  wanted = null;
  const p = P[i], wasOpen = modal.classList.contains('active');
  if (!wasOpen) lastFocus = document.activeElement;
  curId = id;
  content.innerHTML = caseHTML(p, i);
  content.classList.remove('swap'); void content.offsetWidth; content.classList.add('swap');
  document.getElementById('cs-pos').textContent = `${String(i + 1).padStart(2, '0')} / ${String(P.length).padStart(2, '0')}`;
  document.getElementById('cs-spy').innerHTML = SECTIONS.map(([sid, l, ic]) => `<button type="button" data-go="${sid}"><i class="fa-solid ${ic}"></i> ${l}</button>`).join('');
  lbImgs = p.images;
  modal.classList.add('active'); modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  scroller.scrollTo({ top: 0, behavior: 'auto' });
  document.title = `${p.name} · Case Study | Jothibasu`;
  if (!fromHistory) { const h = '#project/' + id; if (wasOpen) history.replaceState(history.state && { cs: id }, '', h); else history.pushState({ cs: id }, '', h); }
  setupSpy(); goLive(content); CaseSections.mount(scroller); updateProgress();
  if (!wasOpen) setTimeout(() => document.getElementById('cs-close').focus({ preventScroll: true }), 60);
}
function closeCaseStudy(fromHistory) {
  wanted = null;
  if (!modal.classList.contains('active')) return;
  modal.classList.remove('active'); modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = ''; document.title = 'Jothibasu | Co-Founder & CTSO';
  if (spyObs) spyObs.disconnect();
  CaseSections.unmount();
  if (!fromHistory && history.state && history.state.cs) history.back(); else if (!fromHistory) history.replaceState(null, '', location.pathname + location.search);
  curId = null;
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
function step(d) { const i = P.findIndex(p => p.id === curId); openCaseStudy(P[(i + d + P.length) % P.length].id); }

function setupSpy() {
  if (spyObs) spyObs.disconnect();
  const btns = [...document.querySelectorAll('#cs-spy button')];
  spyObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) btns.forEach(b => b.classList.toggle('on', b.dataset.go === e.target.id)); }), { root: scroller, rootMargin: '-30% 0px -60% 0px' });
  SECTIONS.forEach(([sid]) => { const el = document.getElementById(sid); if (el) spyObs.observe(el); });
}
function updateProgress() {
  const max = scroller.scrollHeight - scroller.clientHeight;
  document.getElementById('cs-progress').style.transform = `scaleX(${max > 0 ? Math.min(1, scroller.scrollTop / max) : 0})`;
}

/* ---- src/home/js/case-study-events.js ---- */
scroller.addEventListener('scroll', updateProgress, { passive: true });

// In-modal find: filters both sections and marks the matches
content.addEventListener('input', e => { if (e.target.id === 'cs-q') CaseSections.find(e.target.value.trim()); });

// Delegated clicks
modal.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#cs-close')) return closeCaseStudy();
  if (t.closest('#cs-prev')) return step(-1);
  if (t.closest('#cs-next')) return step(1);
  if (t.closest('#cs-share')) { const url = location.origin + location.pathname + '#project/' + curId; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Link copied'), () => toast(url)); return; }
  const go = t.closest('[data-go]'); if (go) { document.getElementById(go.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const op = t.closest('[data-open]'); if (op) return openCaseStudy(op.dataset.open);
  const tc = t.closest('[data-tech]'); if (tc) { view.tech = tc.dataset.tech; view.domain = 'All'; closeCaseStudy(); renderProjects(); document.getElementById('projects').scrollIntoView({ behavior: 'smooth' }); toast(`Showing projects using ${view.tech}`); return; }
  const kw = t.closest('[data-kw]'); if (kw) { view.q = kw.dataset.kw; view.domain = 'All'; view.tech = null; document.getElementById('proj-q').value = view.q; closeCaseStudy(); renderProjects(); document.getElementById('projects').scrollIntoView({ behavior: 'smooth' }); toast(`Searching “${view.q}”`); return; }
  const lb = t.closest('[data-lb]'); if (lb) return openLightbox(+lb.dataset.lb);
});

// Lightbox
const lbEl = document.getElementById('cs-lightbox'), lbImg = document.getElementById('lb-img');
function showLb() { lbImg.dataset.src = lbImgs[lbIdx]; lbImg.onerror = () => picFail(lbImg); lbImg.src = webImage(lbImgs[lbIdx], 2000); document.getElementById('lb-cap').textContent = `${byId(curId).name} · ${lbIdx + 1} / ${lbImgs.length}`; }
function openLightbox(i) { lbIdx = i; showLb(); lbEl.hidden = false; lbEl.querySelector('.lb-x').focus(); }
function closeLightbox() { lbEl.hidden = true; }
lbEl.addEventListener('click', e => { if (e.target.closest('.lb-x') || e.target === lbEl) closeLightbox(); else if (e.target.closest('.lb-p')) { lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length; showLb(); } else if (e.target.closest('.lb-n')) { lbIdx = (lbIdx + 1) % lbImgs.length; showLb(); } });

// Keyboard: Esc, arrows, focus trap
document.addEventListener('keydown', e => {
  if (!modal.classList.contains('active')) return;
  const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (!lbEl.hidden) {
    if (e.key === 'Escape') { e.stopPropagation(); closeLightbox(); } else if (e.key === 'ArrowLeft') { lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length; showLb(); } else if (e.key === 'ArrowRight') { lbIdx = (lbIdx + 1) % lbImgs.length; showLb(); }
    return;
  }
  if (e.key === 'Escape') { if (typing && document.activeElement.value) { document.activeElement.value = ''; document.activeElement.dispatchEvent(new Event('input', { bubbles: true })); } else closeCaseStudy(); }
  else if (!typing && e.key === 'ArrowLeft') step(-1);
  else if (!typing && e.key === 'ArrowRight') step(1);
  else if (!typing && e.key === '/') { e.preventDefault(); const q = document.getElementById('cs-q'); if (q) { document.getElementById('cs-caps').scrollIntoView({ behavior: 'smooth' }); q.focus({ preventScroll: true }); } }
  else if (e.key === 'Tab') {
    const f = [...modal.querySelectorAll('a[href],button:not(:disabled),input')].filter(x => x.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

// Deep links + browser back/forward
function syncFromHash(fromHistory) { const m = location.hash.match(/^#project\/([\w-]+)/); if (m && byId(m[1])) openCaseStudy(m[1], true); else { wanted = null; if (modal.classList.contains('active')) closeCaseStudy(true); } }
window.addEventListener('popstate', () => syncFromHash(true));
if (location.hash) syncFromHash(true);

/* ---- src/home/js/hero.js ---- */
// POINTER EFFECTS: letters and orbs in the hero, card glow, grid highlight, magnetic buttons.
// One frame loop that runs only while something is moving, so an idle page does no work.
(function () {
  if (matchMedia('(hover: none)').matches) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbs = document.querySelectorAll('.animate-orb, .animate-orb-delayed');
  const chars = [...document.querySelectorAll('.brand-char')], glow = document.getElementById('grid-glow');
  const mags = [...document.querySelectorAll('.magnetic-wrap')].map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0 }));
  const lerp = (a, b, t) => a + (b - a) * t;
  let mx = 0, my = 0, gx = 0, gy = 0, target = null, live = false, moved = false, raf = 0, hero = true, lit = false;

  new IntersectionObserver(es => { hero = es[0].isIntersecting; document.body.classList.toggle('hero-away', !hero); }).observe(document.getElementById('hero-bg'));

  function letters() {
    if (!hero && !lit) return;
    const spots = chars.map(c => c.getBoundingClientRect()); lit = false; // read everything first, then write
    chars.forEach((c, i) => {
      const r = spots[i], dist = Math.hypot(mx - r.left - r.width / 2, my - r.top - r.height / 2);
      if (hero && dist < 180) { const power = (180 - dist) / 180; lit = true; c.style.color = 'var(--accent-pink)'; c.style.transform = `translateY(${power * -10}px) scale(${1 + power * 0.15})`; }
      else if (c.style.transform) { c.style.color = ''; c.style.transform = ''; }
    });
  }
  function cardGlow() {
    const card = target && target.closest && target.closest('.theme-card'); if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', `${mx - r.left}px`); card.style.setProperty('--mouse-y', `${my - r.top}px`);
  }
  function aim() {
    mags.map(m => m.el.getBoundingClientRect()).forEach((r, i) => {
      const m = mags[i], dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
      const near = live && r.width && Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.75 + 24;
      m.tx = near ? dx * 0.16 : 0; m.ty = near ? dy * 0.22 : 0;
    });
  }
  function frame() {
    let busy = false;
    if (moved) {
      moved = false; busy = true;
      letters(); cardGlow(); if (!calm) aim();
      if (hero) { const ox = (mx - innerWidth / 2) / innerWidth * 30, oy = (my - innerHeight / 2) / innerHeight * 30; orbs.forEach((orb, i) => { const d = i ? -1 : 1; orb.style.transform = `translate(${ox * d}px, ${oy * d}px)`; }); }
    }
    if (!calm) {
      if (hero && (Math.abs(gx - mx) > .3 || Math.abs(gy - my) > .3)) {
        gx = lerp(gx, mx, 0.14); gy = lerp(gy, my, 0.14); busy = true;
        const box = glow.getBoundingClientRect(); glow.style.setProperty('--gx', (gx - box.left) + 'px'); glow.style.setProperty('--gy', (gy - box.top) + 'px');
      }
      mags.forEach(m => {
        if (Math.abs(m.x - m.tx) < .02 && Math.abs(m.y - m.ty) < .02) { if (!m.tx && !m.ty && m.el.style.translate) m.el.style.translate = ''; return; }
        m.x = lerp(m.x, m.tx, 0.16); m.y = lerp(m.y, m.ty, 0.16); busy = true; m.el.style.translate = `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`;
      });
    }
    raf = busy ? requestAnimationFrame(frame) : 0;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  window.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY; target = e.target; moved = true;
    if (!live) { gx = mx + 1; gy = my; live = true; if (!calm) document.body.classList.add('glow-on'); }
    wake();
  }, { passive: true });
  window.addEventListener('scroll', () => { if (live && hero) { gx += .5; wake(); } }, { passive: true });
  document.addEventListener('mouseleave', () => { live = false; document.body.classList.remove('glow-on'); mags.forEach(m => { m.tx = m.ty = 0; }); wake(); });
})();

/* ---- src/home/js/theme.js ---- */
// THEME TOGGLE
const syncTheme = (mode) => {
  if (mode === 'dark') {
    htmlEl.classList.add('dark');
    themeIcon.className = 'fa-solid fa-moon text-indigo-400';
  } else {
    htmlEl.classList.remove('dark');
    themeIcon.className = 'fa-solid fa-sun text-amber-500';
  }
  localStorage.setItem('jb-portfolio-theme', mode);
};

themeToggleBtn.addEventListener('click', () => {
  syncTheme(htmlEl.classList.contains('dark') ? 'light' : 'dark');
});

syncTheme(localStorage.getItem('jb-portfolio-theme') || 'light');

// SCROLL REVEAL ANIMATIONS
const revealCallback = (entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('reveal');
      // If it's a stagger container or has stagger items, handle children
      if (entry.target.classList.contains('stagger-container')) {
        const items = entry.target.querySelectorAll('.stagger-item');
        items.forEach((item, index) => {
          setTimeout(() => {
            item.classList.add('reveal');
          }, index * 100);
        });
      }
      observer.unobserve(entry.target);
    }
  });
};

const revealObserver = new IntersectionObserver(revealCallback, { threshold: 0.1 });

document.querySelectorAll('.reveal-content, .reveal-slide-up, .reveal-slide-left, .reveal-slide-right, .reveal-zoom-in, .testimonial-card').forEach(el => {
  revealObserver.observe(el);
});

// Stagger items that are not in a container will be handled by their own observer or a parent
document.querySelectorAll('.stagger-item').forEach((el, index) => {
  // Find the closest grid or flex container to use as a stagger group
  const container = el.parentElement;
  if (container && !container.dataset.observed) {
    container.classList.add('stagger-container');
    container.dataset.observed = "true";
    revealObserver.observe(container);
  }
});
