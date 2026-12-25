// ===== PROJECTS + CASE STUDY (data: assets/js/projects/) =====
const P = PROJECT_CATALOG;
const byId = id => P.find(p => p.id === id);
const ICON_LEGACY = { 'React Native': 'react-native', 'Angular': 'angular', 'Node.js': 'nodejs', 'MySQL': 'mysql', 'MongoDB': 'mongodb', 'Redis': 'redis', 'Docker': 'docker', 'Kubernetes': 'kubernets', 'Google Cloud': 'google-cloud', 'AWS': 'aws', 'DigitalOcean': 'digitalocean', 'HTML5': 'html', 'CSS3': 'css', 'Bootstrap': 'bootstrap', 'jQuery': 'jquery', 'JavaScript': 'javascript', 'Java': 'java', 'Photoshop': 'photoshop', 'Illustrator': 'illustrator', 'Sketch': 'sketch', 'After Effects': 'after-effects', 'WebRTC': 'webrtc' };
const techsOf = p => [].concat(...Object.values(p.stack));
const usage = t => P.filter(p => techsOf(p).includes(t)).length;
const view = { domain: 'All', tech: null, q: '' };
const haystack = p => [p.name, p.category, p.summary, p.domain, p.platform, p.keywords.join(' '), techsOf(p).join(' ')].join(' ').toLowerCase();

function picFail(img) { img.onerror = null; img.removeAttribute('srcset'); img.src = img.dataset.src; }

// GIFs start as a still frame; the animation is fetched once the picture is really on screen.
const liveObs = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const img = e.target; liveObs.unobserve(img);
  const next = new Image(); next.onload = () => { img.removeAttribute('srcset'); img.src = next.src; }; next.src = img.dataset.live;
}), { threshold: .5 });
function goLive(root) { if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) root.querySelectorAll('img[data-live]').forEach(i => liveObs.observe(i)); }
goLive(document);

// --- Project grid ---
/** `ready`: the build has already put every card on the page (tools/lib/project-cards.mjs), so only the rest is set. */
function renderProjects(ready) {
  const list = P.filter(p => (view.domain === 'All' || p.domain === view.domain) && (!view.tech || techsOf(p).includes(view.tech)) && (!view.q || view.q.toLowerCase().split(/\s+/).every(w => haystack(p).includes(w))));
  const grid = document.getElementById('project-grid');
  if (ready !== true) grid.innerHTML = list.map(projectCard).join('');
  relayout(grid);
  document.getElementById('proj-count').textContent = `${list.length} of ${P.length} projects` + (view.tech ? ` using ${view.tech}` : '') + (view.q ? ` matching “${view.q}”` : '');
  const pill = document.getElementById('tech-pill');
  pill.hidden = !view.tech;
  pill.innerHTML = view.tech ? `<i class="fa-solid fa-filter"></i> ${esc(view.tech)} <i class="fa-solid fa-xmark"></i>` : '';
  document.querySelectorAll('#proj-filters .chip').forEach(c => { const on = c.dataset.d === view.domain; c.classList.toggle('active', on); c.setAttribute('aria-pressed', on); });
}
