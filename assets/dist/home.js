/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- experiments/shared/js/core/namespace.js ---- */
/**
 * JB namespace + tiny module registry.
 *
 * Why not ES modules? Playgrounds must also open from file:// (double-click),
 * where browsers block module scripts. Classic scripts + one global namespace
 * keep that working while still giving every file an explicit, testable API.
 *
 *   JB.module('motion.Reveal', function (JB) { ...; return Reveal; });
 *   JB.require('motion.Reveal')     // -> Reveal (throws if not loaded)
 *
 * Unit tests run the very same files in Node (see tools/lib/load.cjs).
 */
(function (root) {
  'use strict';
  var JB = root.JB || (root.JB = {});
  if (JB.module) return;

  JB.version = '2.0.0';

  function walk(path, create) {
    var parts = path.split('.'), node = JB;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!node[parts[i]]) { if (!create) return { parent: null, key: null }; node[parts[i]] = {}; }
      node = node[parts[i]];
    }
    return { parent: node, key: parts[parts.length - 1] };
  }

  /** Register a module once; later registrations of the same name are ignored (idempotent loading). */
  JB.module = function (name, factory) {
    var at = walk(name, true);
    if (at.parent[at.key] === undefined) at.parent[at.key] = factory(JB);
    return at.parent[at.key];
  };

  /** Fetch a registered module or fail loudly with the missing dependency name. */
  JB.require = function (name) {
    var at = walk(name, false);
    var v = at.parent ? at.parent[at.key] : undefined;
    if (v === undefined) throw new Error('[JB] Missing module "' + name + '". Check the order in bundle.json.');
    return v;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* ---- experiments/shared/js/services/address.js ---- */
/**
 * Clean addresses: links point at folders ("../", "caching/"), so visitors never see index.html.
 *
 *   location.href = JB.address.page('../caching/')      use this when a script opens a page
 *
 * An old link that still ends in index.html works, and the address bar drops it. Opened from disk
 * (file://) a folder shows a list of files instead, so there the file name is put back.
 */
JB.module('address', () => {
  const inPage = typeof document !== 'undefined' && typeof location !== 'undefined';
  const onDisk = inPage && location.protocol === 'file:';
  const withFile = (path) => path.replace(/^([^?#]*\/)(?=[?#]|$)/, '$1index.html');
  const page = (path) => (onDisk ? withFile(path) : path);

  if (onDisk) {
    addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (a && a.protocol === 'file:' && a.pathname.endsWith('/')) a.setAttribute('href', withFile(a.getAttribute('href')));
    }, true);
  } else if (inPage && location.pathname.endsWith('/index.html')) {
    history.replaceState(history.state, '', location.pathname.replace(/index\.html$/, '') + location.search + location.hash);
  }
  return { page, withFile };
});

/* ---- experiments/shared/js/services/theme-sky/paint.js ---- */
/**
 * The light that travels with a theme change, on one canvas above the page:
 *   night  a violet and pink edge, stars that light up behind it, a few shooting stars
 *   day    a golden edge, sunbeams and drifting sparks
 * `at` is where it starts, `far` how far it must travel, `progress()` how far it is (0 to 1).
 */
JB.module('themeSkyPaint', () => {
  const EDGE = {
    night: [[0, '110,150,255,0'], [.5, '110,150,255,.16'], [.8, '255,82,189,.4'], [.94, '255,226,247,.95'], [1, '255,82,189,0']],
    day: [[0, '255,190,60,0'], [.5, '255,190,60,.22'], [.8, '255,120,90,.42'], [.94, '255,250,225,.95'], [1, '255,170,40,0']],
  };
  const TINT = { night: ['255,255,255', '190,206,255', '255,176,226'], day: ['255,176,32', '255,122,89', '238,30,158'] };
  const AFTERGLOW = 1500; // ms the last lights need once the edge has passed
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => a + Math.random() * (b - a);

  function glint(c, x, y, r) {
    c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
    c.fill();
  }

  return function paint(at, far, dark) {
    const w = innerWidth, h = innerHeight, sharp = Math.min(devicePixelRatio || 1, 1.5), kind = dark ? 'night' : 'day';
    const el = document.createElement('canvas'), c = el.getContext('2d');
    el.className = 'theme-sky'; el.width = w * sharp; el.height = h * sharp; el.setAttribute('aria-hidden', 'true');
    const lights = Array.from({ length: Math.round(Math.max(50, Math.min(140, w * h / 9000))) }, () => {
      const x = between(0, w), y = between(0, h);
      return { x, y, far: Math.hypot(x - at.x, y - at.y), size: Math.random() < .16 ? between(9, 15) : between(2.5, 6), life: between(700, 1400), tint: any(TINT[kind]), born: 0 };
    });
    const shots = dark ? [0, 1, 2].map((i) => { const x = (between(.05, .2) + i * .26) * w, y = between(.05, .3) * h; return { x, y, far: Math.hypot(x - at.x, y - at.y) + 20, wait: i * 170, len: between(.16, .26) * w, born: 0 }; }) : [];
    let start = 0, passed = 0, raf = 0, ended = false;

    function edge(p, r) {
      const wide = 90 + r * .22, fill = c.createRadialGradient(at.x, at.y, Math.max(0, r - wide), at.x, at.y, r + 18);
      EDGE[kind].forEach(([stop, ink]) => fill.addColorStop(stop, `rgba(${ink})`));
      c.globalAlpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 5); c.fillStyle = fill; c.fillRect(0, 0, w, h);
    }
    function beams(t, r) {
      const strength = Math.min(1, t / 260) * Math.max(0, 1 - t / 1700); if (!strength) return;
      const reach = Math.max(1, r * .95), fill = c.createRadialGradient(at.x, at.y, 0, at.x, at.y, reach);
      fill.addColorStop(0, 'rgba(255,196,64,.55)'); fill.addColorStop(.45, 'rgba(255,176,60,.2)'); fill.addColorStop(1, 'rgba(255,176,60,0)');
      c.globalAlpha = strength; c.fillStyle = fill; c.beginPath();
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + t / 5200, wide = i % 2 ? .07 : .035; c.moveTo(at.x, at.y); c.arc(at.x, at.y, reach, a - wide, a + wide); }
      c.fill();
    }
    function light(s, now, r) {
      if (!s.born) { if (r < s.far) return; s.born = now; }
      const age = (now - s.born) / s.life; if (age >= 1) return;
      const glow = Math.sin(Math.PI * Math.pow(age, .6)); c.globalAlpha = glow; c.fillStyle = `rgb(${s.tint})`;
      if (dark) glint(c, s.x, s.y, s.size * (.4 + glow * .6));
      else { const push = 1 + age * 60 / Math.max(60, s.far); c.beginPath(); c.arc(at.x + (s.x - at.x) * push, at.y + (s.y - at.y) * push, s.size * .42 * glow, 0, 7); c.fill(); }
    }
    function shot(s, now, r) {
      if (!s.born) { if (r < s.far) return; s.born = now + s.wait; }
      const p = (now - s.born) / 520; if (p <= 0 || p >= 1) return;
      const head = 1 - Math.pow(1 - p, 2), x = s.x + s.len * 1.6 * head, y = s.y + s.len * .8 * head, tail = s.len * .6 * Math.sin(Math.PI * p);
      const ink = c.createLinearGradient(x, y, x - tail, y - tail / 2); ink.addColorStop(0, '#fff'); ink.addColorStop(1, 'rgba(160,180,255,0)');
      c.globalAlpha = Math.sin(Math.PI * p); c.strokeStyle = ink; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - tail, y - tail / 2); c.stroke();
    }
    function end() { ended = true; cancelAnimationFrame(raf); el.remove(); }

    return {
      end,
      show() { if (!ended) document.body.appendChild(el); }, // a change that was cut short may end before it is shown
      play(progress) {
        const frame = (now) => {
          start = start || now; const t = now - start, p = progress(t), r = p * far;
          if (p >= 1 && !passed) passed = now;
          if (passed && now - passed > AFTERGLOW) return end();
          c.setTransform(sharp, 0, 0, sharp, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h);
          if (!dark) beams(t, r);
          lights.forEach((s) => light(s, now, r)); shots.forEach((s) => shot(s, now, r));
          if (p < 1) edge(p, r);
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      },
    };
  };
});

/* ---- experiments/shared/js/services/theme-sky/wave.js ---- */
/**
 * The theme change on a phone or tablet: one ring of light passes over a page that has already changed.
 * It is a small picture that only grows and fades, so the graphics chip moves it alone. A page snapshot
 * and a full-screen canvas (index.js, paint.js) froze phones for a moment, and nothing here can.
 * `at` is where it starts and `far` how far it must travel.
 */
JB.module('themeSkyWave', () => {
  const SIZE = 240, LENGTH = 720; // px of the picture (see .theme-wave), ms

  return function wave(at, far, dark) {
    const el = document.createElement('div');
    el.className = 'theme-wave' + (dark ? ' night' : ''); el.setAttribute('aria-hidden', 'true');
    el.style.left = at.x - SIZE / 2 + 'px'; el.style.top = at.y - SIZE / 2 + 'px';
    document.body.appendChild(el);
    const grow = el.animate([{ transform: 'scale(.1)', opacity: 1 }, { opacity: .9, offset: .55 }, { transform: `scale(${(far * 2.2 / SIZE).toFixed(2)})`, opacity: 0 }], { duration: LENGTH, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'both' });
    return { over: grow.finished.catch(() => {}).then(() => el.remove()), end: () => grow.cancel() };
  };
});

/* ---- experiments/shared/js/services/theme-sky/index.js ---- */
/**
 * Changing the theme is a sunset or a sunrise: the new theme spreads over the page from the button.
 * Used by the home page, the Labs and the macOS view.
 *
 *   JB.themeSky.run(change, { dark: true, from: button })   change() must switch the theme when called
 *
 * With reduced motion, in a hidden tab or outside a browser, change() simply runs. A browser without
 * View Transitions changes the colours at once and still gets the light passing over the page. A phone or
 * tablet also changes at once and gets a much lighter ring of light (wave.js), so a tap never has to wait.
 */
JB.module('themeSky', (JB) => {
  const paint = JB.require('themeSkyPaint'), wave = JB.require('themeSkyWave');
  const LENGTH = 1050, EASE = 'cubic-bezier(.55,0,.2,1)';
  const inPage = typeof document !== 'undefined' && typeof document.createElement === 'function' && typeof matchMedia === 'function';
  let tap = null, sky = null, turn = 0;
  if (inPage) addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, when: Date.now() }; }, { capture: true, passive: true });

  /** The button if it can be seen, else where the visitor just clicked, else the top right corner. */
  function origin(from) {
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    if (r && r.width && r.bottom > 0 && r.top < innerHeight) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    return tap && Date.now() - tap.when < 1500 ? tap : { x: innerWidth - 48, y: 40 };
  }

  /** While the light travels the browser gives every click to the page itself: finish at once and pass it on. */
  function handOnClicks(move, over) {
    const root = document.documentElement;
    const onClick = (e) => {
      if (e.target !== root || !e.isTrusted) return;
      move.skipTransition();
      over().then(() => {
        const el = document.elementFromPoint(e.clientX, e.clientY); if (!el) return;
        const field = el.closest('a, button, input, select, textarea, [tabindex]'); if (field) field.focus({ preventScroll: true });
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY }));
      });
    };
    addEventListener('click', onClick, true);
    return () => removeEventListener('click', onClick, true);
  }

  /** Colour fades of hundreds of elements are switched off (sky-change) while the page takes its new colours. */
  function runOnTouch(change, at, far, dark, mine) {
    const root = document.documentElement;
    root.classList.add('sky-change'); change();
    const ring = wave(at, far, dark); sky = ring;
    ring.over.then(() => { if (mine === turn) root.classList.remove('sky-change'); });
  }

  function run(change, { dark, from } = {}) {
    if (!inPage || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { change(); return; }
    const root = document.documentElement, mine = ++turn, at = origin(from);
    const far = Math.hypot(Math.max(at.x, innerWidth - at.x), Math.max(at.y, innerHeight - at.y)) + 20;
    if (sky) sky.end();
    if (matchMedia('(pointer: coarse)').matches) { runOnTouch(change, at, far, dark, mine); return; }
    const mySky = sky = paint(at, far, dark);
    if (!document.startViewTransition) {
      change(); mySky.show();
      mySky.play((t) => 1 - Math.pow(1 - Math.min(1, t / LENGTH), 3));
      return;
    }
    root.classList.add('sky-change');
    const move = document.startViewTransition(() => { change(); if (mine === turn) mySky.show(); });
    move.ready.then(() => {
      const circle = (r) => `circle(${r}px at ${at.x}px ${at.y}px)`;
      const grow = root.animate({ clipPath: [circle(0), circle(far)] }, { duration: LENGTH, easing: EASE, fill: 'both', pseudoElement: '::view-transition-new(root)' });
      let last = 0; // the canvas follows the very clock of the circle; once that is gone, the trip is over
      mySky.play((t) => { const p = grow.effect.getComputedTiming().progress; return (last = p === null || t > LENGTH * 3 ? 1 : Math.max(last, p)); });
    }).catch(() => mySky.end()); // skipped by the next click
    const over = move.finished.catch(() => {}).then(() => { stop(); if (mine === turn) root.classList.remove('sky-change'); });
    const stop = handOnClicks(move, () => over);
  }

  /** Sun that turns into a crescent moon; the look is in css/components/theme-sky.css. */
  let icons = 0;
  function icon() {
    const id = 'sm-' + (++icons);
    return '<svg class="theme-ico" viewBox="0 0 24 24" aria-hidden="true"><mask id="' + id + '"><path fill="#fff" d="M0 0h24v24H0z"/><circle class="sm-bite" cx="12" cy="12" r="8"/></mask>' +
      '<path class="sm-rays" d="M12 1.500v2.700M12 19.800v2.700M1.500 12h2.700M19.800 12h2.700M4.600 4.600l1.900 1.900M17.500 17.500l1.900 1.900M4.600 19.400l1.900-1.900M17.500 6.500l1.900-1.900"/>' +
      '<g mask="url(#' + id + ')"><circle class="sm-disc" cx="12" cy="12" r="9"/></g><path class="sm-star" d="M18 3q0 3 3 3q-3 0-3 3q0-3-3-3q3 0 3-3z"/><path class="sm-star two" d="M20.500 11q0 2 2 2q-2 0-2 2q0-2-2-2q2 0 2-2z"/></svg>';
  }

  return { run, icon };
});

/* ---- src/home/js/page.js ---- */
function switchView(v) {
  try { localStorage.setItem('jb-view', v); } catch (e) {}
  if (v === 'os') window.location.href = JB.address.page('experiments/os-portfolio/');
}
const htmlEl = document.documentElement;
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const yearSpan = document.getElementById('year');
yearSpan.textContent = new Date().getFullYear();

// Work for parts further down the page waits its turn: each piece is its own small task, so the first screen
// is painted and answers a tap in between, also on a slow phone.
const waiting = [];
function soon(work) { waiting.push(work); if (waiting.length === 1) requestAnimationFrame(() => setTimeout(nextJob)); }
function nextJob() { waiting[0](); waiting.shift(); if (waiting.length) setTimeout(nextJob); }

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
const pic = (src, sizes) => `<img src="${webImage(src, 960)}" srcset="${webImage(src, 480)} 480w, ${webImage(src, 960)} 960w" sizes="${sizes}" data-src="${src}"${/\.gif$/.test(src) ? ` data-live="${webImage(src, "live")}"` : ""} width="960" height="600" alt="" loading="lazy" decoding="async" onerror="picFail(this)">`;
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
    <button type="button" class="theme-card brand-glow pcard group" style="animation-delay:${i * 70}ms" onclick="openCaseStudy('${p.id}')">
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
soon(function initFilters() {
  const domains = ['All', ...new Set(P.map(p => p.domain))];
  const box = document.getElementById('proj-filters');
  box.innerHTML = domains.map(d => `<button type="button" class="chip" data-d="${esc(d)}"><i class="fa-solid ${DOM_ICON[d] || 'fa-tag'}"></i> ${esc(d)}</button>`).join('');
  document.getElementById('proj-q').addEventListener('input', e => { view.q = e.target.value.trim(); renderProjects(); });
  box.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { view.domain = b.dataset.d; renderProjects(); } });
  document.getElementById('tech-pill').addEventListener('click', () => { view.tech = null; renderProjects(); });
  renderProjects();
});

// Structured data for search engines (built from the catalogue)
soon(function () {
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Production ecosystems by Jothibasu', itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': p.mobile ? 'MobileApplication' : 'SoftwareApplication', name: p.name, description: p.summary, applicationCategory: p.domain, operatingSystem: p.platform, keywords: p.keywords.join(', '), url: location.origin + location.pathname + '#project/' + p.id } })) };
  const el = document.createElement('script'); el.type = 'application/ld+json'; el.textContent = JSON.stringify(ld); document.head.appendChild(el);
});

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

/* ---- src/home/js/letters.js ---- */
// Words whose letters rise and turn pink near the pointer. Screen readers still get the whole word.
// liftLetters(root, words, { reach, lift, when() }) returns near(x, y), to be called when the pointer has moved (hero.js).
function liftLetters(root, words, { reach, lift, when }) {
  words.forEach(b => {
    const text = b.textContent;
    b.innerHTML = `<span class="sr-only">${text}</span><span aria-hidden="true">${text.split(' ').map(w => `<span class="word">${[...w].map(l => `<i>${l}</i>`).join('')}</span>`).join(' ')}</span>`;
  });
  const chars = [...root.querySelectorAll('i')];
  let lit = false;
  return function near(x, y) {
    const on = when(); if (!on && !lit) return;
    const box = root.getBoundingClientRect(); if (!lit && (y < box.top - reach || y > box.bottom + reach)) return;
    const spots = chars.map(c => [box.left + c.offsetLeft + c.offsetWidth / 2, box.top + c.offsetTop + c.offsetHeight / 2]); // read everything first, then write
    lit = false;
    chars.forEach((c, i) => {
      const power = on ? (reach - Math.hypot(x - spots[i][0], y - spots[i][1])) / reach : 0;
      if (power > 0) { lit = true; c.style.color = 'var(--accent-pink)'; c.style.transform = `translateY(${power * -lift}px) scale(${1 + power * .15})`; }
      else if (c.style.transform) { c.style.color = ''; c.style.transform = ''; }
    });
  };
}

/* ---- src/home/js/hero.js ---- */
// POINTER EFFECTS: the letters of the two companies and of the footer, orbs in the hero, card glow, magnetic buttons.
// One frame loop that runs only while something is moving, so an idle page does no work.
(function () {
  if (matchMedia('(hover: none)').matches) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbs = document.querySelectorAll('.animate-orb, .animate-orb-delayed');
  const mags = [...document.querySelectorAll('.magnetic-wrap')].map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0 }));
  const lerp = (a, b, t) => a + (b - a) * t;
  let mx = 0, my = 0, target = null, live = false, moved = false, raf = 0, hero = true;

  new IntersectionObserver(es => { hero = es[0].isIntersecting; document.body.classList.toggle('hero-away', !hero); }).observe(document.getElementById('hero-bg'));

  const names = document.querySelector('.founded'), foot = document.getElementById('foot-name');
  const words = [liftLetters(names, names.querySelectorAll('b'), { reach: 130, lift: 10, when: () => hero && names.classList.contains('on') }), liftLetters(foot, foot.querySelectorAll('span'), { reach: 230, lift: 26, when: () => !hero })];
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
      words.forEach(near => near(mx, my)); cardGlow(); if (!calm) aim();
      if (hero) { const ox = (mx - innerWidth / 2) / innerWidth * 30, oy = (my - innerHeight / 2) / innerHeight * 30; orbs.forEach((orb, i) => { const d = i ? -1 : 1; orb.style.transform = `translate(${ox * d}px, ${oy * d}px)`; }); }
    }
    if (!calm) {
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
    live = true; wake();
  }, { passive: true });
  document.addEventListener('mouseleave', () => { live = false; mags.forEach(m => { m.tx = m.ty = 0; }); wake(); });
})();

/* ---- src/home/js/mark-tiles.js ---- */
// The tiles of the logo (2019/img/logo-inner-page.png), 7 characters each in base 36:
// x and y (two each, times 1.5), width and height (times 2), angle (a third of it, plus 18). Drawn by mark.js.
const MARK_TILES = {
  j: '0807nhi280wnhi1m1cnmi491nnhi3a1wnni672gmhi522knni332mnni4i32nni8038nhi6t38nni613lnni4h3unmi9p3wngi8i3wnni7m45nni5p47nmibb4enhia44hnni714mnnicp4pihi954pnmibm4wnni5q50mni8f52mniam55nnicy56jni6t5amni9t5hnnic15hnni7z5mnnida5qjnib65unmi985ynni6u63nnich65nniah69nni7t6annidn6djni8w6jnnibq6knnia06snnicy6tmnie170jnib571nni7u73mni8q78nnica7ammi9p7fnnide7hnniap7mnniee7oimibr7tnnics80nmi8p80mni9j84nnidt86nmiaf89nmieq8cinibc8fnnica8lnmid98qnnie78wnmi9g8wnnia88znnif190jnib193nnibw97nnics9bnnido9gmniej9knnifc9ojnia29qnniat9snnibl9vnnice9ynnid7a2nmie1a5nnieua9nniflaciniamainnibbakmnic1amnnicsapnnidkasnniecaunmif4axnniftb0jnib1b9nnibqbannicfbcnnid5benmidvbgnnielbjnnifbblnnig0bnjmibebznnic2c0mmicqc1nnidfc3nnie4c5nnietc6nnific8nnig5cajnibpconnicccpnniczcqmnidncrnniebcsnniezctnnifncvnnigacwjnibxdcnnicjdcnnid6ddmnidudemniehdfnnif4dgnnifsdhnnigediimic3dznnicqdzmmidce0nnidze1nnieme1nnif8e2nnifve2mnigge3jnic8elnnicuemmnidgemnnie2emnniepennnifbennnifyeonnigieojnicbf7nnicxf7mnidjf8nmie5f8mnierf8nnifdf8nnifzf9mnigkf9jnicefsnnid0fsnmidlftmnie7ftmmietftnnig1ftnniffftnniglfuinicggdnnid1gdnnidngemnie8gennieugennig1genniglgejnifggennichgymnid2gynmidogynmie9gynnievgymnifggynnig2gynnigmgyjmid3hjnnidohjnnieahjnnifghjmnichhjnnievhjmnig2hjmnigmhjimicii3nnid3i3nnidpi3nnieai3nnievi3nnifhi3nnig2i3nnigmi3jniciinnnievinnnifhinnnid3inmnidpinnnieainnnig2innnigminjnicij7nnid4j7nnidpj7mnieaj7nnievj7nnifhj7nnig2j7nnigmj7jnicijsnnidpjsnnievjsnnifhjsnnid4jsnnieajsnnig2jsnnigmjsjnicikcnnid4kcnnidpkcmnieakcnnievkcnnifhkcnnig2kcnnigmkcjnicikwnnidpkwnnievkwnnifhkwnnid4kwnnieakwnnig2kwnnigmkwjnicilgnmid4lgnmidplgnmiealgnmievlgnmifhlgnmig2lgnmigmlgjmicim0nnid4m0nnidpm0mnieam0nnievm0nnifhm0nnig2m0nnigmm0jnid4mknnieamknnig2mknnigmmkjnicimknnidpmknnievmknnifhmknni8yn5nnicin5nnid4n5nnidpn5mniean5nnievn5nnifhn5nnig2n5nnigmn5ini8hn9cci9ena77i8dnpnnid4npnnieanpnnig2npnni8ynpnni9knpmnic0npenicinpnnidpnpnnievnpnnifhnpnniglnpini7wntbbi9znv87i7so9nni8do9nni8yo9nni9ko9mnia5o9nnibxo9nnicio9nnid4o9nnidpo9mnieao9nnievo9nnifho9nnig2o9nnigko9fnibbobniiaqobnhi7coe89i76otnmi7sotnni8dotnni8yotnmi9kotmmia5otnmiaqotnnibbotnnibxotnmiciotnmid4otnnidpotmmieaotnnievotnmifhotnmig2otnnigjotami6roz77iggp849i6lpdnni76pdnni7spdnni8dpdnni8ypdnni9kpdmnia5pdnniaqpdnnibbpdnnibxpdnnicipdnnid4pdnnidppdmnieapdnnievpdnnifhpdnnig2pdnni63pvdhi6lpynni76pynni8ypynni9kpymnia5pynnibxpynnicipynnidppynnievpynnifhpynni7spynni8dpynniaqpynnibbpynnid4pynnieapynnig2pynnifxqfafi6mqgiji76qinni7sqinni8dqinni8yqinni9kqimnia5qinniaqqinnibbqinnibxqinniciqinnid4qinnidpqimnieaqinnievqinnifhqinni77r0khifgr2lli8yr2nni9kr2mnia5r2nnibxr2nnicir2nnidpr2nnievr2nni7sr2nni8dr2nniaqr2nnibbr2nnid4r2nniear2nni7vrieaievrkmgi8drmnni8yrmnni9krmmnia5rmnniaqrmnnibbrmnnibxrmnnicirmnnid4rmnnidprmmniearmnnie4s085i8ys2nbidps4nfi9ks5mjid4s6nmia5s6nmiaqs6nmibbs6nmibxs6nmicis6nmi',
  o: 'y84i95uyp4t453xb4w463y654ggfxi54ggewl5jggeyi5nggfx961ggevj65ggfwi65ggfxq6bggfvm6jggeyh6oegewc6xggeul6ymmfxy71ggewx72hgfvl73ggeuq7eggfxa7jggetr7miybvh7rggfw47tggfuq7xggexy82ggey8827d5wk85ggftw86ggesz87jzbxg8cggfun8jgges68jiyavb8jggetx8oggewu8qggfvu8rgget58uggfri8zjzasd91ggfqu96isdxw96ggfw897ggetw98ggfuj98ggfxh9bggfq79bgggt69bggev49eggfsf9gggfx09jggerp9kggepo9lggfqz9mggfp29m93iqb9nggevk9qggeon9tf6gt59uggep69uggett9vggfwg9vggesh9wggeps9yggerr9yggfo79yg7fue9zggfr39zggeqf9zggeoqa2ggenra4g7fpaa7ggenca8g7evwa8ggfuwa8ggeo9a9ggepvabggexhacggfxqac7g7myadg6dqiadggertaeggfshaegger5aeggfnuaegget4afggeotafggfx3agggfmkahf5etpajggeneajggepdalggeocamggewmanggen0anggevaanggepyapggeu8arggfmlarggeqlarggfnxasggeowatggfr7atggem7auggeruavggew4awggeltaxggfnhaxggesgaxggepgazggeofb0ggelgb1geet1b1ggen2b1ggeuob3ggeq1b3ggel2b5g9emob5ggfnzb6ggeqnb7ggeozb7ggevlb7ggetlb8ggfmab8ggfr8baggfnkbbggflwbbggfxhbdfgfpjbdggerubdggex5beggflibeggeoibeggen5bgggel4bhggewrbiggesfbiggeq3biggeu2bjggekrbjggemrbjggev1bkggeo2bkggfp1blggekdbmgfemcbnggfqobnggewbbnggfszboggennbpggelybqgger9brggeplbsggek3bsa57llbsggeokbtggen8buggel7bvggevubvggerubwggeuhbxggethbxggektbyggfmtbyggfq5byggfo5bzggekfc0ggep3c0ggemfc1ggek2c3ggfsdc3ggeqpc3ggenpc4ggem1c4ggevcc4ggejoc5gfflnc7ggepnc7ggeonc7ggenac8gger9c9ggfl9c9ggftwcaggfx8cbggfsvcbggekwccggemwccggfwvccggeo7cdggeq6ceggfrtcegcfkiceggeutceggfp6cfggfmicfggewhcgggfk4chggesgch86iqqcihainsciggfm4cjggfjrcjggew1clggelqclggejdcmggeopcmggetccnggendcnggfppcnggelccoggeuacpggfkycqggemycrggevlcrggfj3cr8dwo9csggfklctggfp7ctgdfmkcuggfk7cvggem6cxggenucxggejtcyggforczhagv4czggelsd0ggejgd0ggftrd0ggenfd1ggelfd2ggftfd275vj2d3ggfobd4g9fl1d5ggen1d5ggfx9d68gax0d6ggeknd7ggeund7ggeird7bjvwnd8ggemnd8ggfnwd9gaekadaggew9dbggfm9dbggejwdcggelvdeggfnhdegcejideggevudfggeu5dgggelhdhggfj5dhggfl3djggen3djgffirdjggevedlggekqdmggeiedmggempdnggetqdoafekcdoggembdqggfjydqggeuydrggelxdtggejldtggelkdvggej7dvggex5dxcgfl6dyggfiudyggewudyggeuhdyggekse0ggfwge0ggeige0ggemce1f6ekfe2ggei3e3fgfw2e3ggek1e5ggeu1e6ggem0e7gfevoe7ggejne7ggelme9ggejaeaggfv9ecggfl9ecggeiwecggekveeggeijefggfkhehggfi5ehggfutehggfk4ejggflleka65hvel9gqjqemggfx1enfgeudenggewpeoggejceoggfwceqggflbeqggeizerggeu0es8gekxetggfvyetggfiletggekkevggei7evggevjewggfk6eyggfhueyggejtf0ggev5f1ggejff3ggfhlf358ij1f5ggekxf5ckvuqf5ggfiof7ggekmfaggeiafaghfwzfaggfuafbggewmfcggek9fcggehwfcggew8feggfjvfeggehjffggevufhggejhfhggej4fjggevgfkggeiqfmggfkofneeev2foggeidfoggfkbfqggfhzfrggeunfsggfjyftggfhlftggejkfvggfhbfw8fiwxfwggeu9fwfgfwjfyggfj6fyggfw6g0ggeitg0ggfvsg2ggfifg3ggekdg5egfi2g5ggeveg5ggek0g7ggehog8ggev0g9ggejngaggehagaggfj9gcggeulgdggfivgfggewwggggfu9ggcgeiighggfwigiggfi4gjggew5gkggek3gmggehqgmggevrgnggejpgoggehdgoggfvdgqggejcgrggeh4gr6eiuzgtggeiygtggeikgvggeulgwggfi7gyggewvgzggeu9gzbgfk2h07eihth0ggewih1ggejsh3ggehfh3ggew4h3ggeh3h5dgfjeh5ggfvrh6ggej1h7ggevdh8ggeinhaggfuzhbggfi9hcgheulheggehwhfggewwhgggejuhhggfhihhggeu9hhbgewihjggfjhhjggfh4hkggew5hlggej3hmggevrhnggeiphoggevdhqggeichrggeuzhtggehyhtggfhlhwggejuhwagfumhwggfwxhxggfjjhyggeh7hyggeu9hyehgwjhzggej6i0ggew6i2ggeisi3ggegzi347ivsi4ggeiei5ggevei7ggei1i8ggev1iaggehniaggejvia5ghjmicgheunicggfh9icggfwxidcgfh0ie7gij8ifggeu9ifggewligggfivihggew7iiggeihikggevuikggei3imggfvginggfhqioggfv2iqggfjoirggfhcirggeuoisggeh1it9ggjbitggfwxit9giubivggewnivggeixivggew9iyggeikiyggfu1iy6eivvj0ggei6j0ggfvij3ggehsj3ggejrj5ggev4j5ggfhfj5ggewxj64aih3j7bgejdj7ggeuqj8ggej0jaggeudjaggfwpjaggeimjcggewbjdggftzjdfgfi8jfggevxjfggfhvjhggfvkjiggejujjggehhjkggfv6jkggeh6jmbgejgjmggfusjnggej2joggfwrjpggeufjpggfipjrggfwdjsggfu1jsggeibjtggew0juggehxjwggek5jw5fcvmjwggetsjw6apjwjyggfhkjyggfv9jzggfh8k0bgejjk0ggeuvk1ggej5k3ggeuhk4ggewqk49giirk5ggewgk6ggeu3k6ggfiek7ggfw2k9ggetqk9ggfi0kaggekaka9gfvpkbggejzkcggfhmkcggevbkeggehbke9gdjlkfggeuxkgggej7khggfukkiggfiukjggewiklggeu6klggeigkmggew5knggetsknggfkfkofgei3koggfvrkqggetfkqggfk1kqggehpkrggfvdksggehfkt7gejoktggev0kuggfjakvggeumkxggeiwkyggfu9kzggewil09giijl0ggfw7l2ggetvl2ggekhl2ggei5l3ggekrl45a6vul4ggethl4ggek4l5ggehrl5ggfhil55cfvgl6gget4l7ggejql7ggev2l9ggejdlaggfuplbggfizlcggfubleggekxlfggeillfggewalgggftxlgggekklhggei8lhggevwliggftkljggfk6ljggfhulkggevjllggft6llggejtlmggfv5lnggfstlnggejfloggeurlqggfj1lrggfw8lr46iuelsggflalt9h3l0ltggfioltggfsjltb64u0lvggfknlvggfialwggevzlxggetmlxggek9lyggehxlyegevllzghet9lzggejvm0ggev7m2ggfsvm2ggejim3ggeuum4ggfshm4ggelgm5ggej4m5ggelsm59afugm6ggfs4m7ggel3m7ggeiqm7ggfvxm97csu3m9ggekpmaggeidmaggftpmbggei2mc8gfkcmcggertmdb67vomeggetbmeggfjymfggevamgggesymgggelxmhggfjkmhggfm8mie8suwmiggeskmjggeljmjggfj7mjgheujmlgges6mlggfl5mmggfitmmggeu5mnggertmoggeksmoggeifmoggfvmmq9fttsmqggerfmqggekemrggfmrmrgeftemsggemdmtggfk0mtggfr2mugcfvdmuggft0mvggelzmvggejnmvggeuzmxggesnmxggflmmyggej9myggfqomyg8eulmzggfs9mzggel8n0ggeiwn0ggeqbn2g5du8n2ggervn2ggeikn2bgen7n2ggekun2ggenkn4h9ntun4ggepyn4f4erin4ggemtn5ggekhn5ggevcn68dutgn7ggepkn7f4gr4n7ggemfn7ggek3n7ggep6n9g6it3n9ggeqqn9ggfm2naggfjpnaggeoenagefosnah9iv2nbggespnbggeqdncggeo0ncggeloncggejcncggeuoneggescneggepzneggfnnneggflbneggeiynfggeuangggeryngggepmnhggen9nhggekxnhggetxnjggfrknjggfp8njggemwnjggekjnjggetjnlgger7nlggfounlggfminmggfk6nmggev0nm58wt5nnggeqtnoggeohnoggfm4noggfjsnoggessnqggfqfnqggfj5nq8d4o3nqggelrnqggejenrggeuqnsghfsensggeq2ntghenpntggfldntggeudnvgges0nvggfponvggencnvggekznvggetznxggernnxggfpbnxggemynyggfkmnyggftmnzgger9o0ggfoxo0ggemlo0ggek8o0gget8o2ggfqwo2ggfojo2ggem7o2ggejvo3ggejjo3bk3suo4ggeqio4ggeo6o5ggelto5ggfsho7ggeq4o7ggfnso7ggelgo7ggeufo8gdes3o9ggepro9ggfneoaggel2oaggfu2obggfrpocggfpdocggen1ocggekoocggftooeggfrcoeggep0oeggfmnoeggekbofggetbogggeqyogggeomohggem9ohggejxohggesxojggeqlojggfo8ojggelwojggesjolggeq7olggfnvomggeliomggfu0om65is6onggeptooggenhooggel5ooggersoqggepgoqggfn3oqggfkrorggetrorgeereosggep2otggfmqotghekdotggftdovggfr1ovggfooovggemcovggeszoxggeqnoxggfoboxggflyoyggesmp0ggfq9p0ggenxp0ggfllp0ggfs8p2ggfpwp2ggfnjp2ggfl7p2ggervp4ggfpip5ggen6p5ggekup5ggfrhp7ggfp5p7ggemsp7gget2p9hacr3p9ggforp9ggemfpaggeqqpcggeodpcggem1pcggesopeggfqcpeggeo0peggelnpeggflapggffsbpgggepypgggfnmphggerxpjggeplpjggen8pjggerkplggep7plggemvpmgger6poggeoupoggfmhpoggelspoc7qqspqggfogpqggfm3pqggfqfpsggfo2ptghfrzptg6cq1pvggenppvggerlpwg8cpnpxggfnbpyggemkpzgaipaq0ggemxq0gger8q0gbfowq2ggeqvq3gcfojq5ggeqhq6gdfo5q7ggfq3q8gdfndq8g7inrq9gefpqqagcfpcqcgahoyqdg7iolqec4i',
};

/* ---- src/home/js/mark-shapes.js ---- */
// Shapes the logo is drawn with: a turned tile, and one pair of butterfly wings (they open and close with p.beat).
// Each only adds to the current path, so all of one colour are filled at once.
function tilePath(c, x, y, a, w, h) { const cx = Math.cos(a), sx = Math.sin(a), ax = cx * w, ay = sx * w, bx = -sx * h, by = cx * h; c.moveTo(x - ax - bx, y - ay - by); c.lineTo(x + ax - bx, y + ay - by); c.lineTo(x + ax + bx, y + ay + by); c.lineTo(x - ax + bx, y - ay + by); c.closePath(); }
function wingPath(c, p, span, lower) {
  const k = span * p.big * p.m, open = .28 + .72 * Math.abs(Math.cos(p.beat)), cs = Math.cos(p.dir), sn = Math.sin(p.dir);
  const X = (x, y) => p.fx + (x * open * cs - y * sn) * k, Y = (x, y) => p.fy + (x * open * sn + y * cs) * k;
  for (const q of [-1, 1]) {
    c.moveTo(X(0, 0), Y(0, 0));
    if (lower) { c.bezierCurveTo(X(q * .9, .05), Y(q * .9, .05), X(q * .95, .85), Y(q * .95, .85), X(q * .42, .85), Y(q * .42, .85)); c.quadraticCurveTo(X(q * .12, .6), Y(q * .12, .6), X(0, .1), Y(0, .1)); }
    else { c.bezierCurveTo(X(q * .25, -.8), Y(q * .25, -.8), X(q * 1.15, -1.15), Y(q * 1.15, -1.15), X(q * 1.15, -.5), Y(q * 1.15, -.5)); c.bezierCurveTo(X(q * 1.1, .05), Y(q * 1.1, .05), X(q * .4, .2), Y(q * .4, .2), X(0, 0), Y(0, 0)); }
  }
}

/* ---- src/home/js/mark-flight.js ---- */
// THE LOGO TAKES OFF: held long enough, neighbouring tiles fold into one small butterfly each. They fly to a few places in
// the hero and wait there. Touch a swarm and it flies home and becomes its part of the logo again. Started by mark.js.
// markFlight(box, letters, ink, say, done): `ink()` gives the two colours, `say(text)` the line under the logo.
function markFlight(box, letters, ink, say, done) {
  const hero = document.getElementById('hero'), sky = document.createElement('canvas'), c = sky.getContext('2d');
  const small = innerWidth < 1024, CELL = small ? 46 : 36, SPAN = small ? 11 : 14, TOUCH = small ? 70 : 88, WAIT = 30;
  const PLACES = small ? [[.86, .03], [.86, .36], [.2, .82], [.55, .99]] : [[.6, .02], [.93, .24], [.88, .6], [.56, 1], [.13, .8]];
  const rand = (a, b) => a + Math.random() * (b - a), ease = (v, to, speed, dt) => v + (to - v) * (1 - Math.exp(-speed * dt));
  sky.className = 'mark-sky'; sky.setAttribute('aria-hidden', 'true'); hero.append(sky);

  const UP = 90, width = document.documentElement.clientWidth, H = hero.getBoundingClientRect(), y0 = H.top - UP, // the sky begins a little above the hero
     B = box.getBoundingClientRect(), sharp = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
  const s = B.width / 835, ox = B.left, oy = B.top - y0, high = H.height + UP + 40;
  sky.style.left = -H.left + 'px'; sky.style.top = -UP + 'px'; sky.style.width = width + 'px'; sky.style.height = high + 'px'; sky.width = width * sharp; sky.height = high * sharp;

  // The places lie in the part of the hero that is on screen now, clear of the fixed header
  const top = Math.max(0, (small ? 150 : 84) - y0) + (small ? 62 : 84), foot = Math.min(high, innerHeight - y0) - (small ? 60 : 78);
  const swarms = PLACES.map(([x, y], i) => ({ i, x: Math.max(58, Math.min(width - 58, x * width)), y: top + Math.max(0, foot - top) * y, turn: rand(0, 6), home: false, went: 0, all: [] }));

  const tiles = letters.flatMap((list, k) => {
    const cells = new Map();
    list.forEach(p => {
      Object.assign(p, { hx: ox + p.x * s, hy: oy + p.y * s, fx: ox + p.px * s, fy: oy + p.py * s, ux: p.vx * s, uy: p.vy * s, m: 0, size: 1, ink: k, lead: null, down: false });
      const id = Math.floor(p.x / CELL) + '.' + Math.floor(p.y / CELL); if (cells.has(id)) p.lead = cells.get(id); else cells.set(id, p);
    });
    return list;
  });
  const flies = tiles.filter(p => !p.lead).sort((a, b) => a.ink - b.ink || a.y - b.y), rest = tiles.filter(p => p.lead);
  flies.forEach((p, n) => {
    const swarm = swarms[Math.floor(n / flies.length * swarms.length)], a = rand(0, 6.28), r = Math.sqrt(Math.random()) * (small ? 50 : 72);
    Object.assign(p, { swarm, ax: Math.cos(a) * r, ay: Math.sin(a) * r * .8, late: rand(0, .8), beat: rand(0, 6), pace: rand(9, 15), big: rand(.7, 1.2), curl: rand(-1, 1), dir: rand(-1, 1) }); swarm.all.push(p);
  });

  let raf = 0, last = performance.now(), age = 0, over = false;
  function step(dt) {
    let busy = false;
    for (const p of flies) {
      const w = p.swarm, going = w.home && w.went > p.late * .7;
      if (!w.home && age < p.late) { p.fx += rand(-.5, .5); p.fy += rand(-.5, .5); busy = true; continue; }
      const breeze = Math.sin(age * 1.3 + p.beat) * 9;
      const gx = going ? p.hx : w.x + Math.cos(age * .5 + w.turn) * 10 + p.ax * Math.cos(age * .35 * p.curl) - p.ay * Math.sin(age * .35 * p.curl) + breeze;
      const gy = going ? p.hy : w.y + Math.sin(age * .7 + w.turn) * 9 + p.ay * Math.cos(age * .35 * p.curl) + p.ax * Math.sin(age * .35 * p.curl) + breeze * .6;
      const dx = gx - p.fx, dy = gy - p.fy, d = Math.hypot(dx, dy) + 1e-6, near = Math.min(1, d / 160), pull = going ? 15 : 5.5, drag = going ? 7 : 4;
      const side = p.curl * near * 420; // a bow in the way there, and a flutter that dies down on landing
      p.ux += (dx * pull - p.ux * drag - dy / d * side + Math.sin(age * 5 + p.beat * 3) * 260 * near) * dt; p.uy += (dy * pull - p.uy * drag + dx / d * side + Math.cos(age * 6 + p.beat) * 260 * near) * dt;
      p.fx += p.ux * dt; p.fy += p.uy * dt;
      const fast = Math.hypot(p.ux, p.uy); if (fast > 30) { const want = Math.atan2(p.uy, p.ux) + Math.PI / 2; p.dir += Math.atan2(Math.sin(want - p.dir), Math.cos(want - p.dir)) * Math.min(1, dt * 7); }
      p.beat += dt * (p.pace + Math.min(10, fast / 30)) * .9;
      if (going && d < 26) p.down = true;
      p.m = ease(p.m, p.down ? 0 : 1, p.down ? 9 : 5, dt); if (p.down && p.m < .01) p.m = 0;
      if (!going || p.m > 0 || d > .4) busy = true; else { p.fx = p.hx; p.fy = p.hy; p.ux = p.uy = 0; }
    }
    for (const p of rest) { // the other tiles slip into their butterfly and come out again when it lands
      const l = p.lead;
      if (l.down) { p.size = ease(p.size, 1, 7, dt); p.fx = ease(p.fx, p.hx, 9, dt); p.fy = ease(p.fy, p.hy, 9, dt); if (1 - p.size > .01 || Math.abs(p.fx - p.hx) + Math.abs(p.fy - p.hy) > .4) busy = true; }
      else if (l.m > .02) { p.size = ease(p.size, 0, 6, dt); p.fx = ease(p.fx, l.fx, 10, dt); p.fy = ease(p.fy, l.fy, 10, dt); busy = true; }
    }
    swarms.forEach(w => { if (w.home) w.went += dt; });
    return busy;
  }

  function draw() {
    c.setTransform(sharp, 0, 0, sharp, 0, 0); c.clearRect(0, 0, width, high);
    ink().forEach((colour, k) => {
      const paint = (alpha, add) => { c.globalAlpha = alpha; c.beginPath(); for (const p of letters[k]) add(p); c.fill(); };
      c.fillStyle = colour;
      paint(1, p => { const f = p.lead ? p.size : 1 - p.m; if (f > .02) tilePath(c, p.fx, p.fy, p.a, p.w * s * f, p.h * s * f); });
      paint(.6, p => { if (!p.lead && p.m > .02) wingPath(c, p, SPAN, true); }); paint(.95, p => { if (!p.lead && p.m > .02) wingPath(c, p, SPAN, false); });
    });
    c.globalAlpha = 1;
  }

  const left = () => swarms.filter(w => !w.home).length;
  const tell = () => say(left() ? `${small ? 'Tap' : 'Catch'} the butterflies: ${swarms.length - left()} of ${swarms.length} home` : 'All home');
  function call(w) { if (!w || w.home) return; w.home = true; tell(); if (navigator.vibrate) navigator.vibrate(10); }
  const under = e => { if (over || age < 1.3) return null; const r = sky.getBoundingClientRect(); return swarms.find(w => !w.home && Math.hypot(e.clientX - r.left - w.x, e.clientY - r.top - w.y) < TOUCH); };
  const pass = e => call(under(e));
  // A tap meant for a swarm must not also press what lies below it
  let caught = 0;
  const press = e => { const w = under(e); if (w) { call(w); caught = e.timeStamp; } };
  const click = e => { if (caught && e.timeStamp - caught < 700) { e.preventDefault(); e.stopPropagation(); } caught = 0; };
  const resized = () => { if (document.documentElement.clientWidth !== width) end(); };
  const gaze = new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting) end(); });

  function end() {
    if (over) return; over = true; cancelAnimationFrame(raf); gaze.disconnect(); sky.remove();
    removeEventListener('pointermove', pass); removeEventListener('pointerdown', press, true); removeEventListener('click', click, true); removeEventListener('resize', resized);
    done();
  }
  function frame(now) {
    const dt = Math.min(.034, (now - last) / 1000); last = now; age += dt;
    if (age > WAIT && Math.floor((age - WAIT) / .8) > swarms.length - left() - 1) call(swarms.find(w => !w.home)); // nobody came: they find the way alone
    const busy = step(dt); draw();
    if (!left() && !busy) { end(); return; }
    raf = requestAnimationFrame(frame);
  }
  addEventListener('pointermove', pass, { passive: true }); addEventListener('pointerdown', press, true); addEventListener('click', click, true); addEventListener('resize', resized); gaze.observe(hero);
  tell(); draw(); raf = requestAnimationFrame(frame);
  return { swarms, get flying() { return !over; } }; // for tests
}

/* ---- src/home/js/mark-hold.js ---- */
// Pressing and holding the logo, and the line of text under it. A finger or mouse that wanders off lets go.
// markHold(box, { free(), began(), ended() }) returns say(text, ms): shows the line, for a while or until the next call.
function markHold(box, { free, began, ended }) {
  const note = document.createElement('span'), touch = matchMedia('(pointer: coarse)').matches;
  note.className = 'mark-say'; note.setAttribute('aria-hidden', 'true'); box.append(note);
  let quiet = 0, from = null;
  const say = (text, stay) => { clearTimeout(quiet); if (text) note.textContent = text; note.classList.toggle('on', !!text); if (stay) quiet = setTimeout(() => say(''), stay); };
  const letGo = () => { if (from) { from = null; ended(); } };

  box.addEventListener('pointerdown', e => { if (!free() || e.button) return; from = e; say(''); began(); });
  addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 14) letGo(); }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(ev => addEventListener(ev, letGo));
  box.addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });
  box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && free()) say('Press and hold', 2600); });
  if (touch) setTimeout(() => { if (free() && !from) say('Press and hold', 4000); }, 3500);
  return say;
}

/* ---- src/home/js/mark.js ---- */
// THE LOGO, ALIVE: its own tiles fly in and build the J and the o. The loose ones at the two tips keep drifting, all of
// them move away from a pointer, a tap bursts them apart, and holding
// it turns them into butterflies (mark-flight.js). 
(function () {
  const box = document.getElementById('mark'), canvas = box.querySelector('canvas'), c = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, W = 835, H = 685, PAD = .3;
  const n = (s, i, len) => parseInt(s.substr(i, len), 36);
  const read = (s, side) => Array.from({ length: s.length / 7 }, (_, k) => {
    const i = k * 7, x = n(s, i, 2) / 1.5, y = n(s, i + 2, 2) / 1.5, a = (n(s, i + 6, 1) - 18) * 3 * Math.PI / 180;
    const loose = Math.max(0, Math.min(1, side < 0 ? (300 - y) / 260 : (360 - y) / 300 * Math.max(0, (x - 560) / 240))); // how near the tip
    return { x, y, a, w: n(s, i + 4, 1) / 4, h: n(s, i + 5, 1) / 4, loose, px: x, py: y, vx: 0, vy: 0, spin: 0, wait: 0, grow: 1, side };
  });
  const letters = [read(MARK_TILES.j, -1), read(MARK_TILES.o, 1)], tiles = letters.flat();
  const HOLD = 1500, still = document.createElement('canvas'), touch = matchMedia('(pointer: coarse)').matches;
  let ink = [], scale = 1, rest = false, skip = 0, raf = 0, last = 0, seen = false, hand = null, held = 0, flight = null, flew = false, drift = 1;

  const colours = () => { const s = getComputedStyle(document.documentElement); ink = ['--accent-blue', '--accent-pink'].map(v => s.getPropertyValue(v)); rest = false; if (flight) ghost(); else draw(0); wake(); };
  function size() {
    const r = canvas.getBoundingClientRect(), sharp = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2);
    canvas.width = r.width * sharp; canvas.height = r.height * sharp; scale = canvas.width / (W * (1 + PAD * 2)); rest = false; if (!flight) draw(0);
  }
  /** Draws the tiles `pick` accepts. Once all are at rest only the drifting tips are drawn anew, over a picture of the others. */
  function draw(t, pick, to = c) {
    if (!ink.length) return;
    const c = to; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
    if (rest && to !== still.getContext('2d')) c.drawImage(still, 0, 0);
    const ox = W * PAD * scale, oy = H * PAD * scale;
    letters.forEach((list, k) => {
      c.fillStyle = ink[k];
      for (const p of list) {
        if (pick && !pick(p)) continue;
        const sway = calm ? 0 : p.loose * p.loose * drift, x = p.px + Math.sin(t * 1.1 + p.y * .02 + p.x * .012) * 15 * sway * p.side, y = p.py + Math.cos(t * .9 + p.x * .02) * 11 * sway;
        const a = p.a + p.spin, w = p.w * p.grow, h = p.h * p.grow; // plain rectangles: far cheaper than one path of a thousand corners
        if (!a) { c.setTransform(scale, 0, 0, scale, ox, oy); c.fillRect(x - w, y - h, w * 2, h * 2); continue; }
        const cos = Math.cos(a) * scale, sin = Math.sin(a) * scale;
        c.setTransform(cos, sin, -sin, cos, ox + x * scale, oy + y * scale); c.fillRect(-w, -h, w * 2, h * 2);
      }
    });
  }
  const drifts = p => p.loose > .12;
  function frame(now) {
    if (flight || !ink.length) { raf = 0; return; }
    raf = seen ? requestAnimationFrame(frame) : 0;
    drift = Math.min(1, drift + (now - last) / 2500); // after a landing the tips start to sway again little by little
    if (rest && !hand && !held) { if (++skip % 2) draw(now / 1000, drifts); last = now; return; } // the slow drift needs only every other frame
    rest = false;
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    const charge = held ? Math.min(1, (now - held) / HOLD) : 0; // the longer it is held, the more it trembles
    if (charge === 1) { takeOff(); return; }
    let moving = !!hand || !!held;
    for (const p of tiles) {
      if (p.wait > 0) { p.wait -= dt; moving = true; continue; }
      p.grow = Math.min(1, p.grow + dt * 3.5);
      if (held) { p.vx += (Math.random() - .5) * 9000 * charge * dt * (1 + charge); p.vy += (Math.random() - .5) * 9000 * charge * dt * (1 + charge); }
      else if (hand) { // the pointer pushes the tiles around it
        const dx = p.px - hand.x, dy = p.py - hand.y, d = Math.hypot(dx, dy) || 1;
        if (d < 120) { const push = (1 - d / 120) * 5200 * dt / d; p.vx += dx * push; p.vy += dy * push; }
      }
      p.vx += ((p.x - p.px) * 42 - p.vx * 7.5) * dt; p.vy += ((p.y - p.py) * 42 - p.vy * 7.5) * dt;
      p.px += p.vx * dt; p.py += p.vy * dt; p.spin *= Math.exp(-3.2 * dt);
      if (Math.abs(p.vx) + Math.abs(p.vy) > 1.5 || Math.abs(p.x - p.px) + Math.abs(p.y - p.py) > .4 || Math.abs(p.spin) > .01) moving = true;
    }
    if (!moving) {
      tiles.forEach(p => { p.px = p.x; p.py = p.y; p.vx = p.vy = p.spin = 0; });
      still.width = canvas.width; still.height = canvas.height; draw(0, p => !drifts(p), still.getContext('2d')); rest = true;
    }
    draw(now / 1000, rest ? drifts : null);
  }
  function wake() { if (!raf && seen && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const say = calm ? () => {} : markHold(box, { free: () => !flight, began: () => { flew = false; held = performance.now(); hand = null; rest = false; wake(); }, ended: () => { held = 0; } });
  function takeOff() {
    held = 0; flew = true; hand = null; if (navigator.vibrate) navigator.vibrate(25);
    flight = markFlight(box, letters, () => ink, say, () => {
      flight = null; tiles.forEach(p => { p.px = p.x; p.py = p.y; p.vx = (p.x - 420) * .5; p.vy = (p.y - 340) * .5; p.spin = 0; p.wait = 0; p.grow = 1; }); // a small breath as it closes
      drift = 0; rest = false; say('All home', 1800); draw(performance.now() / 1000); wake();
    });
    tiles.forEach(p => { p.px = p.x; p.py = p.y; p.spin = 0; p.grow = 1; }); ghost();
  }
  /** What stays behind while the tiles are away: a faint picture of the logo. */
  function ghost() { drift = 0; c.globalAlpha = .13; draw(0); c.globalAlpha = 1; }

  // Arriving: each letter blows in from its own tip and fills from the foot up
  if (!calm) tiles.forEach(p => { p.grow = 0; p.px = p.x + p.side * (60 + Math.random() * 150); p.py = p.y - 40 - Math.random() * 150; p.spin = (Math.random() - .5) * 6; p.wait = .1 + (1 - p.y / H) * .7 + Math.random() * .25; });

  const at = e => { const r = box.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  addEventListener('pointermove', e => { if (seen && !held && !flight) { const h = at(e); hand = h.x > -120 && h.x < W + 120 && h.y > -120 && h.y < H + 120 ? h : null; } }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, e => { if (e.pointerType !== 'mouse') hand = null; }, { passive: true }));
  document.addEventListener('mouseleave', () => { hand = null; });
  box.addEventListener('click', e => {
    if (calm || flight || flew) return; const h = at(e);
    tiles.forEach(p => { const dx = p.px - h.x, dy = p.py - h.y, d = Math.hypot(dx, dy) || 1, kick = (1200 + Math.random() * 2400) * Math.exp(-d / 520); p.vx += dx / d * kick; p.vy += dy / d * kick; p.spin += (Math.random() - .5) * 7; });
    rest = false; wake();
  });
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; wake(); }).observe(box);
  new MutationObserver(colours).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  new ResizeObserver(size).observe(box);
  soon(colours); // after the first paint: asking for a colour now would make the browser lay out the page an extra time
})();

/* ---- src/home/js/numbers.js ---- */
// THE NUMBERS: pressing one swaps the set below it (html/numbers.html, css/numbers.css). The blocks do not
// just appear: each new one grows out of the old ones that stood in its place, so eleven years become two companies.
(function () {
  const box = document.getElementById('nums'), keys = [...box.querySelectorAll('.nums-line button')], sets = [...box.querySelectorAll('.nums-set')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = 0, tour = 0;

  // The page lists the years up to the last edit. Later ones are added here, "Today" moves to the newest,
  // and "10+" grows in steps of five (15+ from 2031), so the hero is right in any year without an edit.
  const years = sets[0], yearOf = li => +li.querySelector('b').textContent, thisYear = new Date().getFullYear();
  const today = years.lastElementChild.querySelector('span'), first = yearOf(years.firstElementChild);
  for (let y = yearOf(years.lastElementChild) + 1; y <= thisYear; y++) years.insertAdjacentHTML('beforeend', `<li><b>${y}</b></li>`);
  years.lastElementChild.append(today);
  keys[0].textContent = Math.max(10, Math.floor((thisYear - first) / 5) * 5) + '+';

  sets.forEach(s => [...s.children].forEach((li, i, all) => li.style.setProperty('--p', (i / (all.length - 1)).toFixed(3))));

  /** Where block n of `count` starts from: its share of one old block, or all the old blocks it replaces. */
  function origin(old, n, count) {
    const first = Math.floor(n * old.length / count), r = old[first];
    if (count >= old.length) {
      const mates = [...Array(count).keys()].filter(k => Math.floor(k * old.length / count) === first), w = r.width / mates.length;
      return { left: r.left + w * mates.indexOf(n), top: r.top, width: w, height: r.height };
    }
    const group = old.slice(first, Math.max(first + 1, Math.floor((n + 1) * old.length / count)));
    const left = Math.min(...group.map(g => g.left)), top = Math.min(...group.map(g => g.top));
    return { left, top, width: Math.max(...group.map(g => g.right)) - left, height: Math.max(...group.map(g => g.bottom)) - top };
  }

  function show(i) {
    if (i === now) return;
    const old = [...sets[now].children].map(li => li.getBoundingClientRect());
    keys.forEach((k, n) => k.setAttribute('aria-pressed', n === i));
    sets.forEach((s, n) => s.classList.toggle('on', n === i));
    now = i;
    if (calm || !document.body.animate) return;
    const blocks = [...sets[i].children], spots = blocks.map(li => li.getBoundingClientRect()); // read everything, then move
    blocks.forEach((li, n) => {
      const a = origin(old, n, blocks.length), b = spots[n];
      li.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transform: 'none' }],
        { duration: 620, delay: n * 12, easing: 'cubic-bezier(.3, 1.15, .4, 1)', fill: 'backwards' });
    });
  }

  // The hero plays by itself, number by number, round and round. A press or a tap gives the visitor time to look,
  // then it goes on. It waits while they point at the blocks, use the keyboard here, or cannot see the hero.
  const BEAT = 3800, REST = 12000, stage = document.getElementById('nums-stage'), mouse = matchMedia('(hover: hover)');
  let seen = false;
  const busy = () => document.hidden || document.querySelector('#case-study-modal.active') || box.querySelector(':focus-visible') || (mouse.matches && stage.matches(':hover'));
  const plan = wait => { clearTimeout(tour); if (seen && !calm) tour = setTimeout(() => { if (!busy()) show((now + 1) % sets.length); plan(BEAT); }, wait); };
  keys.forEach((k, i) => k.addEventListener('click', () => { show(i); plan(REST); }));
  box.addEventListener('pointerdown', () => plan(REST));
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; plan(BEAT); }, { threshold: .35 }).observe(stage);
})();

/* ---- src/home/js/focus-dial.js ---- */
// THE DIAL: four rings a visitor can drag, flick or tap. Each has weight: it spins on, slows down, and clicks into
// place when its gap comes close to the light. The light stops at the first ring that is out of line.
// ringDial(el, { onMove(level), onOpen() }) returns { aim(targets), shuffle() }. Look: css/focus-dial.css.
function ringDial(dial, { onMove, onOpen }) {
  const R = [92, 140, 188, 236], REACH = [.345, .53, .715, .9, 1], CATCH = 13, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rings = [...dial.querySelectorAll('.fo-ring')].map(el => ({ el, a: parseFloat(el.style.getPropertyValue('--from')), v: 0, goal: null }));
  let raf = 0, last = 0, held = null, level = -1;
  const near = a => ((a + 180) % 360 + 360) % 360 - 180; // -180 to 180, 0 is in line

  function draw() {
    // A ring that only rushes past does not count, and one that has clicked in may swing a little
    rings.forEach(r => { r.open = Math.abs(near(r.a)) < (r.open ? 9 : 2) && (r.goal === 0 || Math.abs(r.v) < 5 || (held && held.ring === r && r.a === 0)); r.el.style.transform = `rotate(${r.a.toFixed(2)}deg)`; r.el.classList.toggle('on', r.open); });
    const shut = rings.findIndex(r => !r.open), now = shut < 0 ? 4 : shut;
    if (now === level) return;
    if (now > level && level >= 0 && held && navigator.vibrate) navigator.vibrate(12);
    const opened = now === 4 && level >= 0;
    level = now; dial.dataset.step = level; dial.style.setProperty('--reach', REACH[level]);
    onMove(level); if (opened) { onOpen(); if (!calm) burst(); }
  }
  function frame(t) {
    const dt = Math.min(.032, (t - last) / 1000 || .016); last = t;
    let busy = false;
    rings.forEach(r => {
      if (held && held.ring === r) return;
      if (r.goal === null) { // rolling free: friction, and the catch near the gap
        r.v *= Math.exp(-1.7 * dt); r.a += r.v * dt;
        if (Math.abs(near(r.a)) < CATCH && Math.abs(r.v) < 150) r.goal = 0; else if (Math.abs(r.v) < 3) r.v = 0;
      }
      if (r.goal !== null) { // a spring pulls it to its place
        const off = near(r.a - r.goal); r.v += (-off * 95 - r.v * 13) * dt; r.a += r.v * dt;
        if (Math.abs(off) < .15 && Math.abs(r.v) < 2) { r.a = r.goal; r.v = 0; r.goal = null; }
      }
      if (r.v || r.goal !== null) busy = true;
    });
    draw(); raf = busy ? requestAnimationFrame(frame) : 0;
  }
  function wake() {
    if (calm) { rings.forEach(r => { if (r.goal === null && Math.abs(near(r.a)) < CATCH) r.goal = 0; if (r.goal !== null) r.a = r.goal; r.v = 0; r.goal = null; }); draw(); return; }
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }

  /** Light leaving the dial: a ring of light and sparks. */
  function burst() {
    const add = (cls, frames, opts) => { const el = document.createElement('i'); el.className = cls; dial.append(el); el.animate(frames, { fill: 'both', ...opts }).finished.then(() => el.remove(), () => el.remove()); };
    [0, 130].forEach(delay => add('fo-wave', [{ transform: 'scale(.2)', opacity: .9 }, { transform: 'scale(1.12)', opacity: 0 }], { duration: 900, delay, easing: 'cubic-bezier(.2,.7,.3,1)' }));
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * 360 + Math.random() * 12, far = 48 + Math.random() * 16;
      add('fo-spark' + (i % 3 ? '' : ' pink'), [{ transform: `rotate(${a}deg) translateX(30cqw) scaleX(.3)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `rotate(${a}deg) translateX(${far}cqw) scaleX(1)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.3,1)' });
    }
  }

  const spot = e => { const b = dial.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, r = Math.hypot(x, y) / b.width * 520; return { angle: Math.atan2(y, x) * 180 / Math.PI, core: r < 62, i: r < 62 || r > 268 ? -1 : R.reduce((best, v, i) => (Math.abs(v - r) < Math.abs(R[best] - r) ? i : best), 0) }; };
  const warm = i => rings.forEach((r, n) => r.el.classList.toggle('hot', n === i));
  function shuffle() { rings.forEach((r, i) => { r.goal = (i % 2 ? 1 : -1) * (50 + Math.random() * 110); r.v = (i % 2 ? 1 : -1) * 700; }); wake(); }

  dial.addEventListener('pointerdown', e => {
    const s = spot(e); if (s.core) { dial.dispatchEvent(new Event('core')); return; } if (s.i < 0) return;
    const ring = rings[s.i]; ring.goal = null; ring.v = 0; held = { ring, angle: s.angle, raw: ring.a, t: e.timeStamp, way: 0 };
    dial.setPointerCapture(e.pointerId); warm(s.i); dial.classList.add('held');
  });
  dial.addEventListener('pointermove', e => {
    const s = spot(e); if (!held) { warm(s.i); return; }
    const d = near(s.angle - held.angle), dt = Math.max(4, e.timeStamp - held.t) / 1000, ring = held.ring;
    held.raw += d; held.way += Math.abs(d); held.angle = s.angle; held.t = e.timeStamp;
    ring.v = ring.v * .6 + d / dt * .4;
    ring.a = Math.abs(near(held.raw)) < 4 ? 0 : held.raw; draw(); // it clicks into the gap under the finger
  });
  const letGo = e => {
    if (!held) return; const { ring, way, t } = held; held = null; dial.classList.remove('held'); if (e.pointerType !== 'mouse') warm(-1);
    if (e.timeStamp - t > 90) ring.v = 0;
    if (way < 4 && e.type === 'pointerup') { if (Math.abs(near(ring.a)) < 2) { ring.a = 0; ring.v = 900; } else ring.goal = 0; } // a tap: spin it, or turn it into line
    ring.v = Math.max(-1100, Math.min(1100, ring.v)); wake();
  };
  dial.addEventListener('pointerup', letGo); dial.addEventListener('pointercancel', letGo);
  dial.addEventListener('pointerleave', () => { if (!held) warm(-1); });
  draw();
  return { shuffle, aim(goals) { rings.forEach((r, i) => { if (!held || held.ring !== r) r.goal = goals[i]; }); wake(); } };
}

/* ---- src/home/js/focus.js ---- */
// FOCUS: as each promise is reached, its ring turns into line. Visitors can also turn the rings themselves (focus-dial.js):
// Shuffle starts a round against the clock. Reaching the next promise ends the round and puts the rings in their place.
soon(function () {
  const el = document.getElementById('fo-dial'), say = document.getElementById('fo-say'), key = document.getElementById('fo-key');
  const items = [...document.querySelectorAll('.fo-item')], heads = items.map(i => i.querySelector('h3, .fo-rule'));
  const LINE = .6, AWAY = [-138, 96, -74, 154], HINT = 'Drag a ring to turn it';
  let step = -1, began = 0, best = Infinity;
  const mode = () => { key.textContent = began ? 'Line up' : 'Shuffle'; };

  const dial = ringDial(el, {
    onMove(level) { say.textContent = began ? `${level} of 4 let the light through` : HINT; },
    onOpen() {
      if (!began) return;
      const time = (performance.now() - began) / 1000, record = time < best && best < Infinity; began = 0; best = Math.min(best, time); mode();
      say.textContent = `All in line in ${time.toFixed(1)} s. ${record ? 'Your best yet.' : 'It ships.'}`;
    },
  });
  function press() {
    if (began) { began = 0; mode(); dial.aim([0, 0, 0, 0]); return; }
    began = performance.now(); mode(); say.textContent = 'Turn every gap to the light'; dial.shuffle();
  }
  key.addEventListener('click', press); el.addEventListener('core', press);

  function sync() {
    const now = heads.filter(h => h.getBoundingClientRect().top < innerHeight * LINE).length;
    if (now === step) return;
    step = now; began = 0; mode();
    dial.aim(AWAY.map((a, i) => (i < step ? 0 : a)));
    items.forEach((it, i) => it.classList.toggle('now', i === step - 1));
  }
  // It reports only when a heading crosses the reading line, so scrolling itself does no work
  const watch = new IntersectionObserver(sync, { rootMargin: `0px 0px -${Math.round((1 - LINE) * 100)}% 0px` });
  heads.forEach(h => watch.observe(h));
});

/* ---- src/home/js/voices.js ---- */
// ENDORSEMENTS: point at a name, press it, use the arrow keys, or swipe the words (html/testimonials.html, css/voices.css).
soon(function () {
  const box = document.getElementById('voices'), names = [...box.querySelectorAll('.voices-who button')], says = [...box.querySelectorAll('.voices-say figure')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = 0, wait = 0, from = null;

  function show(i) {
    i = (i + says.length) % says.length; if (i === now) return; now = i;
    names.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    says.forEach((s, n) => s.classList.toggle('on', n === i));
    if (!calm) says[i].querySelector('blockquote').animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }
  names.forEach((b, i) => {
    b.addEventListener('click', () => show(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); wait = setTimeout(() => show(i), 90); } });
    b.addEventListener('pointerleave', () => clearTimeout(wait));
    b.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!step) return;
      e.preventDefault(); show(now + step); names[now].focus();
    });
  });
  const words = box.querySelector('.voices-say');
  words.addEventListener('pointerdown', e => { from = e.pointerType === 'mouse' ? null : e; });
  words.addEventListener('pointerup', e => { if (from && Math.abs(e.clientX - from.clientX) > 45) show(now + (e.clientX < from.clientX ? 1 : -1)); from = null; });
  words.addEventListener('pointercancel', () => { from = null; });
});

/* ---- src/home/js/theme.js ---- */
// THEME: the page changes with a sunset or a sunrise from the button (experiments/shared/js/services/theme-sky)
const savedTheme = () => localStorage.getItem('jb-portfolio-theme') === 'dark' ? 'dark' : 'light';
const syncTheme = (mode) => {
  const dark = mode === 'dark';
  htmlEl.classList.toggle('dark', dark);
  themeToggleBtn.setAttribute('aria-pressed', dark);
  themeToggleBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  themeToggleBtn.title = dark ? 'Light mode' : 'Dark mode';
};
themeToggleBtn.innerHTML = JB.themeSky.icon();
themeToggleBtn.addEventListener('click', () => {
  const mode = savedTheme() === 'dark' ? 'light' : 'dark';
  localStorage.setItem('jb-portfolio-theme', mode);
  JB.themeSky.run(() => syncTheme(mode), { dark: mode === 'dark', from: themeToggleBtn });
});

syncTheme(savedTheme());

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

document.querySelectorAll('.reveal-content, .reveal-slide-up, .reveal-slide-left, .reveal-slide-right, .reveal-zoom-in').forEach(el => {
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
