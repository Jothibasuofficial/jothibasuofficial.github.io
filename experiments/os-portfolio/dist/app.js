/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- shared/js/services/address.js ---- */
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

/* ---- shared/js/services/small-screen.js ---- */
/**
 * Phones: a friendly note on pages that show a lot at once, and help to keep the result in view.
 *
 *   JB.smallScreen.notice('OSI Model Explorer')   "better on a bigger screen", once; the visitor can always go on
 *   JB.smallScreen.show(element)                  after a tap, scroll to what it changed (does nothing on a wide screen)
 *
 * Playgrounds marked `desktop: true` in assets/js/playgrounds get the note from boot.
 */
JB.module('smallScreen', () => {
  const KEY = 'jb-small-screen';
  const inPage = typeof document !== 'undefined' && typeof matchMedia === 'function';
  const matches = (query) => inPage && matchMedia(query).matches;
  const isPhone = () => matches('(max-width: 767px), (max-height: 480px) and (pointer: coarse)');
  const seen = () => { try { return localStorage.getItem(KEY) === 'ok'; } catch (e) { return false; } };
  const remember = () => { try { localStorage.setItem(KEY, 'ok'); } catch (e) { /* private mode: it asks again next time */ } };

  const DRAWING = '<svg viewBox="0 0 200 104" aria-hidden="true"><rect class="l" x="42" y="8" width="116" height="74" rx="8"/><path class="l" d="M26 92h148l-6 6H32z"/>' +
    '<rect class="p a" x="50" y="16" width="44" height="58" rx="4"/><rect class="p b" x="99" y="16" width="51" height="26" rx="4"/><rect class="p c" x="99" y="48" width="51" height="26" rx="4"/></svg>';

  async function sendLink(button) {
    const link = { title: document.title, url: location.href };
    if (navigator.share) { try { await navigator.share(link); } catch (e) { /* the visitor closed the sheet */ } return; }
    try { await navigator.clipboard.writeText(link.url); button.textContent = 'Link copied'; } catch (e) { button.textContent = 'Copy it from the address bar'; }
  }

  function notice(name) {
    if (!isPhone() || seen() || window.top !== window || document.querySelector('.big-note')) return null;
    const box = document.createElement('dialog');
    box.className = 'big-note';
    box.setAttribute('aria-labelledby', 'big-note-title');
    box.innerHTML = DRAWING + '<h2 id="big-note-title">Better on a bigger screen</h2><p></p>' +
      '<button type="button" class="go">Continue on this phone</button><button type="button" class="send">Send the link to my computer</button>';
    box.querySelector('p').textContent = name + ' shows a lot at once. It works here too, but on a computer you see everything side by side.';
    const [go, send] = box.querySelectorAll('button');
    go.addEventListener('click', () => box.close());
    send.addEventListener('click', () => sendLink(send));
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // a tap beside the note
    box.addEventListener('close', () => { remember(); box.remove(); });
    document.body.appendChild(box);
    if (box.showModal) box.showModal(); else box.remove();
    return box;
  }

  function show(el) {
    if (!el || !matches('(max-width: 900px)')) return;
    const top = el.getBoundingClientRect().top + scrollY - 76; // clear of the header that stays on top
    scrollTo({ top, behavior: matches('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth' });
  }

  return { notice, show, isPhone, KEY };
});

/* ---- shared/js/services/theme-sky/paint.js ---- */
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

/* ---- shared/js/services/theme-sky/wave.js ---- */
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

/* ---- shared/js/services/theme-sky/index.js ---- */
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

/* ---- js/data/portfolio-data.js ---- */
// ===== PORTFOLIO DATA =====
// All content mirrors the main portfolio (../../index.html, ../../2019/*, ../../assets/js/*).
// Paths are relative to experiments/os-portfolio/index.html. ROOT points at the site root.
var ROOT = '../../';
var PERSON = {
  name: 'Jothibasu',
  role: 'Co-Founder & CTSO',
  headline: 'Co-Founder & CTSO | 2x Founder | AI Strategy • Enterprise Security • Cloud Architecture • 0-to-1 Global Scaling',
  tagline: 'AI Strategy · Enterprise Security · Cloud Architecture',
  location: 'Harur, Tamil Nadu, India',
  email: 'jothibasuofficial@gmail.com',
  avatar: ROOT + 'assets/images/profile.jpg',
  resume: ROOT + '2019/docs/Jothibasu_New.pdf',
  bio: 'Co-Founder & Chief Technology & Security Officer at Smart Audit, and a 2x tech founder. Most technology leaders either know how to innovate fast with AI and cloud, or how to govern and secure at enterprise scale. Having built two companies from the ground up, I bridge both. Over the past decade my career has evolved from writing the first lines of full-stack code to leading AI-driven product architecture, engineering execution and cybersecurity governance at the executive level.',
  philosophy: 'AI and infrastructure are never science experiments; they must be commercial engines that drive measurable customer value, operational speed and competitive advantage.',
  focus: [
    ['AI Strategy & Production Engineering', 'Embedding practical, scalable AI capabilities into core products while maintaining accuracy, reliability and ROI.'],
    ['AI Governance, Cybersecurity & Risk', 'Securing enterprise data, cloud ecosystems and AI workflows to meet strict global compliance and audit standards.'],
    ['0-to-1 Global Product Scaling', 'Taking ambitious concepts from early architecture to resilient, multi-market software platforms.'],
    ['Founder-to-Boardroom Leadership', 'Aligning technical roadmaps, security posture and AI investments directly with commercial growth.']
  ],
  topSkills: ['Cloud Security', 'Threat & Vulnerability Management', 'Data Encryption Standard (DES)'],
  languages: [['Tamil', 'Native or bilingual'], ['English', 'Full professional']],
  certifications: ['Certified System Architect'],
  links: {
    github: 'https://github.com/jothibasuofficial',
    githubWork: 'https://github.com/jothibasu-smartaudit',
    blog: 'https://learnfromzero.blogspot.in',
    linkedin: 'https://www.linkedin.com/in/jothibasuofficial/',
    medium: 'https://medium.com/@jothibasuofficial',
    twitter: 'https://twitter.com/ImJothiBasu',
    facebook: 'https://www.facebook.com/Jothibasu.officialpage'
  }
};

// Projects come from the shared catalogue (../../assets/js/projects/, based on 2019/projects/*.html).
function _flat(stack) { var out = []; Object.keys(stack).forEach(function (k) { stack[k].forEach(function (t) { if (out.indexOf(t) < 0) out.push(t); }); }); return out; }
var PROJECTS = PROJECT_CATALOG.map(function (c) {
  var pre = function (x) { return ROOT + x; };
  return {
    id: c.id, name: c.name, kind: c.kind, category: c.category, color: c.color, mobile: !!c.mobile, featured: !!c.featured,
    keywords: c.keywords || [], domain: c.domain, platform: c.platform, role: c.role, tagline: c.tagline, desc: c.summary,
    features: c.features, responsibilities: c.responsibilities, engineering: c.engineering, stack: c.stack, tech: _flat(c.stack),
    link: c.link || '', linkLabel: c.linkLabel || '', altLink: c.altLink || '', altLabel: c.altLabel || '', demo: c.demo || '',
    thumb: pre(webImage(c.cover, 960)), images: c.images.map(pre)
  };
});

// Playgrounds (each opens inside the OS Safari) come from the site-wide catalogue (../../assets/js/playgrounds/), the single
// source of truth shared with experiments/index.html. Only live entries with macOS folder art appear here.
var LABS = (typeof PLAYGROUND_CATALOG !== 'undefined' ? PLAYGROUND_CATALOG : [])
  .filter(function (p) { return p.status === 'live' && p.os; })
  .map(function (p) {
    return { id: p.os.id, name: p.name, glyph: p.os.glyph, c1: p.os.c1, c2: p.os.c2, topic: p.os.topic, desc: p.summary, path: 'experiments/' + p.path };
  });

var ARTICLES = [
  { id: 'thirst', title: 'The Big Thirst: Is AI Taking Our Water?', topic: 'AI & Sustainability', source: 'Medium', cover: ROOT + 'assets/images/blog/big-thirst.svg', url: 'https://medium.com/@jothibasuofficial/the-big-thirst-is-ai-taking-our-water-434f42b736a5', desc: 'Every prompt has a water bill. Where data centers use it, and how smarter cooling can cut it.' },
  { id: 'prompt', title: 'AI Prompt-to-Life: “Hey Omnitrix, Give Me the Perfect Alien for This Situation”', topic: 'AI & Prompting', source: 'Medium', cover: ROOT + 'assets/images/blog/prompt-to-life.svg', url: 'https://medium.com/@jothibasuofficial/ai-prompt-to-life-hey-omnitrix-give-me-the-perfect-alien-for-this-situation-9fda6e8b4c81', desc: 'AI can help with almost anything, if you ask well. Why clear, specific prompts get better answers.' },
  { id: 'y2038', title: 'Want to know about the year 2038?', topic: 'Computing', source: 'Medium', cover: ROOT + 'assets/images/blog/year-2038.svg', url: 'https://medium.com/@jothibasuofficial/want-to-know-about-the-year-2038-af074b46d268', desc: 'On 19 January 2038, many 32-bit clocks run out of numbers. What could break, and how it gets fixed.' },
  { id: 'eng', title: 'Engineering: Computer Science — Is it the right career?', topic: 'Career Strategy', source: 'LinkedIn', cover: ROOT + '2019/img/blog/engineering.jpeg', url: 'https://www.linkedin.com/pulse/engineering-computer-science-what-good-choose-your-career-jothi-basu/', desc: 'Application of scientific, economic, and practical knowledge in order to design and maintain structures.' },
  { id: 'time', title: 'Why There Are 24 Hours In A Day And 60 Minutes In An Hour?', topic: 'Physics & History', source: 'Medium', cover: ROOT + '2019/img/blog/time.gif', url: 'https://medium.com/@jothibasuofficial/why-there-are-24-hours-in-a-day-and-60-minutes-in-an-hour-b670879cbe99', desc: 'Exploring how we organize our time and why it is the way it is.' },
  { id: 'c', title: 'Why C Should be your First Programming Language?', topic: 'Programming', source: 'Learn From Zero', cover: ROOT + '2019/img/blog/c_lang.jpg', url: 'https://learnfromzero.blogspot.com/2016/11/why-c-should-be-your-first-programming.html', desc: 'The most beautiful and charming language that lays the foundation for all modern software engineering.' },
  { id: 'autoscale', title: 'Auto Scaling and Deployment of Node.js', topic: 'DevOps', source: 'Medium', cover: ROOT + 'assets/images/blog/autoscale-node.svg', url: 'https://medium.com/@jothibasuofficial/auto-scaling-and-deployment-of-node-js-327b381a95d8', desc: 'Packing an Express app in Docker and scaling it on Google Kubernetes Engine with GitHub Actions.' },
  { id: 'happiness', title: 'Can you program happiness?', topic: 'Technology & Life', source: 'Medium', cover: ROOT + 'assets/images/blog/program-happiness.svg', url: 'https://medium.com/@jothibasuofficial/can-you-program-happiness-83ac440fac51', desc: 'Why technology should serve people, not replace their judgment.' },
  { id: 'palindrome', title: 'Palindrome Linked List Check', topic: 'Algorithms', source: 'Blogger', cover: ROOT + '2019/img/blog/linked-list.png', url: 'https://welcometojothibasu.blogspot.com/2017/11/check-if-linked-list-of-integers-is.html', desc: 'How to check whether a linked list of integers is a palindrome.' },
  { id: 'lifi', title: 'Data Transfers at Gigabits to Terabits', topic: 'Network', source: 'Blogger', cover: ROOT + '2019/img/blog/lifi.jpg', url: 'https://smartupgradersontechnology.blogspot.com/2016/11/data-transfers-at-gigabits-to-terabits.html', desc: 'Li-Fi and the road to terabit wireless data transfer.' }
];

var ARCHIVE = [
  { title: 'Math and Nature', url: 'https://learnfromzero.blogspot.com/2017/06/math-and-nature.html', cover: ROOT + '2019/img/blog/math.jpg' },
  { title: "Earth's End Points", url: 'https://learnfromzero.blogspot.com/2016/12/earths-north-end-and-south-end.html', cover: ROOT + '2019/img/blog/earth.jpg' },
  { title: 'Algorithms That Dominate Our World', url: 'https://learnfromzero.blogspot.com/2017/06/algorithms-that-dominate-our-world.html', cover: ROOT + '2019/img/blog/algorithms.jpg' },
  { title: 'Where Do Deleted Files Go?', url: 'https://learnfromzero.blogspot.com/2017/02/where-do-deleted-files-go.html', cover: ROOT + '2019/img/blog/files.jpeg' },
  { title: 'Cloud Playlist', url: 'https://www.youtube.com/playlist?list=PLYc3s0QbCO6-oqLP_lB9sKAlDxz3e2Muo', cover: '' }
];

// Sites the in-OS Safari knows about (display URL → metadata). 'src' means it can be embedded.
function projectDesc(id) { return PROJECTS.filter(function (p) { return p.id === id; })[0].desc; }
var SITES = {
  'jothibasuofficial.github.io': { title: 'Jothibasu — Co-Founder & CTSO', src: JB.address.page(ROOT), desc: 'The main portfolio.' },
  'jothibasuofficial.github.io/experiments': { title: 'Interactive Playgrounds', src: JB.address.page(ROOT + 'experiments/'), desc: 'Interactive playgrounds for growing engineers.' },
  'developer.exchange-data.com': { title: 'EDI Client Portal', ext: 'https://developer.exchange-data.com/', img: ROOT + '2019/img/projects/edi/home.png', desc: projectDesc('edi') },
  'smartaudit.co': { title: 'Smart Audit', ext: 'https://smartaudit.co', img: ROOT + 'assets/images/projects/smart-audit/home.png', desc: projectDesc('smartaudit') },
  'compliancebox.co': { title: 'Compliance Box', ext: 'https://compliancebox.co', img: ROOT + 'assets/images/projects/compliance-box/hero.png', desc: projectDesc('compliancebox') },
  'glukoin.com': { title: 'GLUKOIN®', ext: 'https://glukoin.com', img: ROOT + '2019/img/projects/glukoin/home.png', desc: projectDesc('glukoin-web') },
  'strakin.com': { title: 'Strakin Technologies', ext: 'http://strakin.com', img: ROOT + '2019/img/projects/strakin/home.png', desc: projectDesc('strakin') },
  'github.com/jothibasuofficial': { title: 'jothibasuofficial on GitHub', ext: PERSON.links.github, desc: 'Source code and open projects.' },
  'github.com/jothibasu-smartaudit': { title: 'jothibasu-smartaudit on GitHub', ext: PERSON.links.githubWork, desc: 'Smart Audit engineering work on GitHub.' },
  'linkedin.com/in/jothibasuofficial': { title: 'Jothibasu on LinkedIn', ext: PERSON.links.linkedin, desc: 'Professional profile, recommendations and experience.' },
  'medium.com/@jothibasuofficial': { title: 'Jothibasu on Medium', ext: PERSON.links.medium, desc: 'Latest writing and thought leadership.' }
};
LABS.forEach(function (l) {
  SITES['jothibasuofficial.github.io/' + l.path.replace(/\/$/, '')] = { title: l.name, src: JB.address.page(ROOT + l.path), desc: l.desc };
});

/* ---- js/data/portfolio-data/people.js ---- */
/* What people say. */
var TESTIMONIALS = [
  { name: 'Stalin Subramani', role: 'Founder & CEO', org: 'Strakin', logo: ROOT + '2019/img/testimonials/strakin.png', text: 'One of the most interesting personality to work with, His energy and dedication is very high. He never hesitate to take any challenging work, and completes with high quality. He is the go to person if you want to get something done very quickly with high quality. He is a good team player, He make sure his team learns along with him. His dedication and composed attitude will take him to new heights.' },
  { name: 'Neeraj Yadav', role: 'Founder & Director', org: '121Event', logo: ROOT + '2019/img/testimonials/121Event.jpg', text: 'I have worked with Jothi for quite few months now, he has been excellent with his design inputs for the project. Jothi is excellent with his technical skills on React native, thorough professional and a great human being. I loved working with you Jothi on 121Event app and would love to work with you in future.' },
  { name: 'Manikandaprabhu', role: 'Co-founder', org: 'Search Anything', logo: ROOT + '2019/img/testimonials/search_anything.png', text: 'Jothibasu is one of the best among all people I have ever met and is a loyal student, understands complex matters. As I remember, Jothibasu was a very productive person and is a multi-skilled person with vast knowledge. He is careful, proactive, self motivated and intelligent team player. Both smart and professional. Highly recommended.' },
  { name: 'Sarada P. Satapathy', role: 'Senior Manager', org: 'Pegasystems', logo: ROOT + '2019/img/testimonials/pega.png', text: 'Jothi Basu was a vivid learner that I came across during the Tech Course I we deliver at his college under University Academic program. All the best to you in your upcoming career.' },
  { name: 'Arun N', role: 'Sys Admin', org: 'Acceletrade', logo: ROOT + '2019/img/testimonials/acceletrade.png', text: 'Jothi Basu is talented and hard working professional, He has strong technical skills and he is also a continuous learner. He can be trusted with any project and he will figure out the way to complete the project.' },
  { name: 'Annamalai Arunagiri', role: 'System Architect', org: 'HCL', logo: ROOT + '2019/img/testimonials/hcl.png', text: 'Jothibasu is such a technically skilled person and continuous learner, self disciplined and self learner, well planned person to do the task. Sometime, I surprised his dedication to his work.' },
  { name: 'Raghuvaran Modupalli', role: 'Data Scientist', org: 'Accenture AI', logo: ROOT + '2019/img/testimonials/accenture.png', text: "He's such a nice guy with lots of skills. Great skills in coding and such a humble, kind-earthed person." },
  { name: 'Sathiyaseelan Ravi', role: 'Software Engineer', org: 'Mphasis', logo: ROOT + '2019/img/testimonials/mphasis.png', text: 'He is Brilliant, Intelligence, smart and hardworking IT professional. A man with a B-Quadrant mindset. He is my mentor and advisor. He is well matured in every aspect of his life. He maintains a good network. He takes 100% responsibility for his work. He always has a different perspective in all matters.' }
];

/* ---- js/data/portfolio-data/career.js ---- */
/* Experience, education and skills. */
var EXPERIENCE = [
  { role: 'Chief Technology & Security Officer', company: 'Smart Audit', period: 'Jun 2025 – Present', logo: ROOT + '2019/img/experience/smart-audit-new.png',
    points: ['Drive the combined product engineering vision and information security architecture to scale the Smart Audit platform safely.', 'Formally responsible for the strategic design, implementation and maintenance of compliance frameworks.', 'Oversee multi-tenant data isolation architecture, end-to-end data encryption strategies and system resilience protocols.', 'Embed DevSecOps practices and secure-by-design principles into the software development and deployment pipeline.', 'Act as the technical and security liaison for enterprise accounting and auditing clients during procurement and security reviews.'] },
  { role: 'Chief Technology Officer', company: 'Smart Audit', period: 'Jul 2020 – Jun 2025', logo: ROOT + '2019/img/experience/smart-audit-new.png',
    points: ['Set the vision for how technology is used in the company and ensured technological resources met short and long-term needs.', 'Outlined goals for research and development, and timelines for development and deployment of all technological services.', 'Made executive decisions on the company’s technological requirements and mentored team members.', 'Stayed on top of technology trends and ensured all technology practices adhered to regulatory standards.'] },
  { role: 'Full Stack Engineer', company: 'Smart Audit', period: 'Sep 2019 – Jul 2020', logo: ROOT + '2019/img/experience/smart-audit.png',
    points: ['Executed the full software development life cycle (SDLC) and wrote well-designed, testable code.', 'Produced specifications, determined operational feasibility and integrated software components into a fully functional system.', 'Troubleshot, debugged and upgraded existing systems; deployed programs and evaluated user feedback.'] },
  { role: 'Founding Engineer', company: 'Strakin Technologies Pvt Ltd', period: 'Jun 2018 – Aug 2019', logo: ROOT + '2019/img/experience/strakin.png',
    points: ['Engaged in all phases of the SDLC: gathering and analysing business requirements, responding to outages and creating application system models.', 'Coordinated with the Technical Director and collaborated on design and implementation of features.', 'Produced well-organized, optimized and documented source code; contributed to technical design documentation.'] },
  { role: 'Full Stack Engineer', company: 'Strakin Technologies Pvt Ltd', period: 'Oct 2017 – Feb 2018', logo: ROOT + '2019/img/experience/strakin.png',
    points: ['Worked with the core team to gain real-world software engineering experience in the development of software projects.', 'Solved problems as a team, explored new technologies and reported progress regularly.'] },
  { role: 'Founder & CEO', company: 'Search Anything', period: 'Jan 2016 – Apr 2022', logo: ROOT + '2019/img/experience/search_anything.png',
    points: ['Key to the inception and execution of Search Anything’s business model, including design and development of core operations.', 'Ran daily facets of the company, set the strategic vision and aligned initiatives with core values and culture.', 'Led development and implementation of products and services for clients across domestic and international markets.'] }
];

var EDUCATION = [
  { degree: 'Bachelor of Engineering — Computer Science Engineering', school: 'Chennai Institute of Technology', period: '2014 – 2018', note: 'Secured 8/10 CGPA' },
  { degree: 'Higher Secondary Course Certificate', school: 'Annai MHSS Nambipatty · State Board, Tamilnadu', period: '2012 – 2014', note: 'Secured 85.33%' },
  { degree: 'Secondary School Leaving Certificate', school: 'Annai MHSS Nambipatty · State Board, Tamilnadu', period: '2010 – 2012', note: 'Secured 88.8%' }
];

var SKILLS = {
  development: [
    ['React Native', 'react-native'], ['Angular', 'angular'], ['Node.js', 'nodejs'], ['JavaScript', 'javascript'], ['Java', 'java'],
    ['HTML5', 'html'], ['CSS3', 'css'], ['Bootstrap', 'bootstrap'], ['jQuery', 'jquery'],
    ['MongoDB', 'mongodb'], ['MySQL', 'mysql'], ['Redis', 'redis'], ['Kafka', 'kafka'], ['WebRTC', 'webrtc'],
    ['Docker', 'docker'], ['Kubernetes', 'kubernets'], ['AWS', 'aws'], ['Google Cloud', 'google-cloud'], ['DigitalOcean', 'digitalocean']
  ],
  design: [
    ['Sketch', 'sketch'], ['Adobe XD', 'xd'], ['Illustrator', 'illustrator'], ['Photoshop', 'photoshop'], ['Premiere Pro', 'premiere'], ['After Effects', 'after-effects']
  ]
};
function skillIcon(slug) { return ROOT + '2019/img/brands/' + slug + '.svg'; }

/* ---- js/components/prefs/look.js ---- */
/* Theme, accent, wallpaper and brightness. */
function systemPrefersDark() {
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function applyTheme() {
  currentTheme = prefs.theme === 'auto' ? (systemPrefersDark() ? 'dark' : 'light') : prefs.theme;
  document.documentElement.setAttribute('data-theme', currentTheme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', currentTheme === 'dark' ? '#101014' : '#e9ecf5');

  var label = document.getElementById('theme-label');
  if (label) label.textContent = currentTheme === 'dark' ? 'Dark' : 'Light';
  var ccSub = document.getElementById('cc-theme-sub');
  if (ccSub) ccSub.textContent = currentTheme === 'dark' ? 'Dark' : 'Light';
  var ccDark = document.getElementById('cc-dark');
  if (ccDark) ccDark.classList.toggle('on', currentTheme === 'dark');
  var apple = document.getElementById('mb-apple-icon');
  if (apple) apple.src = 'assets/images/macOS/' + (currentTheme === 'dark' ? 'apple-white.svg' : 'apple.svg');

  if (typeof refreshSettingsUI === 'function') refreshSettingsUI();
}

function setThemePref(mode) {
  prefs.theme = mode;
  savePrefs();
  var dark = mode === 'auto' ? systemPrefersDark() : mode === 'dark';
  if (dark === (currentTheme === 'dark')) { applyTheme(); return; }
  currentTheme = dark ? 'dark' : 'light';
  JB.themeSky.run(applyTheme, { dark: dark });
}

function toggleTheme() {
  setThemePref(currentTheme === 'dark' ? 'light' : 'dark');
}

function applyAccent() {
  var a = ACCENTS[prefs.accent] || ACCENTS.blue;
  var root = document.documentElement.style;
  root.setProperty('--accent', a.hex);
  root.setProperty('--selected-bg', a.hex);
}

function setAccent(key) {
  if (!ACCENTS[key]) return;
  prefs.accent = key;
  savePrefs();
  applyAccent();
  if (typeof refreshSettingsUI === 'function') refreshSettingsUI();
}

function applyWallpaper() {
  var wp = document.getElementById('wallpaper');
  if (wp) wp.setAttribute('data-wp', prefs.wallpaper);
  document.documentElement.setAttribute('data-wp', prefs.wallpaper);
}

function setWallpaper(id) {
  if (!WALLPAPERS.some(function (w) { return w.id === id; })) return false;
  prefs.wallpaper = id;
  savePrefs();
  applyWallpaper();
  if (typeof refreshSettingsUI === 'function') refreshSettingsUI();
  return true;
}

function cycleWallpaper() {
  var idx = WALLPAPERS.findIndex(function (w) { return w.id === prefs.wallpaper; });
  var next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
  setWallpaper(next.id);
  return next;
}

function applyBrightness() {
  var dim = document.getElementById('brightness-veil');
  var v = Math.max(40, Math.min(100, prefs.brightness));
  if (dim) dim.style.opacity = ((100 - v) / 100 * 0.85).toFixed(3);
  document.querySelectorAll('.js-brightness').forEach(function (el) { el.value = v; });
}

function setBrightness(v) {
  prefs.brightness = parseInt(v, 10) || 100;
  savePrefs();
  applyBrightness();
}

/* ---- js/components/prefs.js ---- */
// ===== SYSTEM PREFERENCES (theme, accent, wallpaper, brightness, dock) =====
// Single source of truth. Settings app, Control Center, Terminal & Spotlight all call into here.
// View preference shared with the classic site ('os' | 'classic')
function goClassic() {
  try { localStorage.setItem('jb-view', 'classic'); } catch (e) {}
  window.location.href = JB.address.page('../../?view=classic');
}
var PREFS_KEY = 'jb-os-prefs-v3';
var DEFAULT_PREFS = { theme: 'auto', wallpaper: 'portrait', accent: 'blue', brightness: 100, dockSize: 56, dockMag: true };
var prefs = {};
var currentTheme = 'light'; // effective theme after resolving "auto"

var ACCENTS = {
  blue:     { name: 'Blue',     hex: '#007AFF' },
  purple:   { name: 'Purple',   hex: '#AF52DE' },
  pink:     { name: 'Pink',     hex: '#FF2D55' },
  red:      { name: 'Red',      hex: '#FF453A' },
  orange:   { name: 'Orange',   hex: '#FF9500' },
  yellow:   { name: 'Yellow',   hex: '#E5B800' },
  green:    { name: 'Green',    hex: '#30B94D' },
  graphite: { name: 'Graphite', hex: '#7D7D85' }
};

var WALLPAPERS = [
  { id: 'aurora',   name: 'Aurora' },
  { id: 'dune',     name: 'Dune' },
  { id: 'horizon',  name: 'Horizon' },
  { id: 'graphite', name: 'Graphite' },
  { id: 'portrait', name: 'Portrait' }
];

function loadPrefs() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}; } catch (e) { saved = {}; }
  prefs = {};
  Object.keys(DEFAULT_PREFS).forEach(function (k) { prefs[k] = saved.hasOwnProperty(k) ? saved[k] : DEFAULT_PREFS[k]; });
}

function savePrefs() {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* storage may be blocked on file:// */ }
}

function applyDockPrefs() {
  document.documentElement.style.setProperty('--dock-size', prefs.dockSize + 'px');
}

function setDockSize(px) {
  prefs.dockSize = Math.max(40, Math.min(72, parseInt(px, 10) || 56));
  savePrefs();
  applyDockPrefs();
}

function setDockMagnify(on) {
  prefs.dockMag = !!on;
  savePrefs();
  if (typeof dockReset === 'function') dockReset();
}

function initPrefs() {
  loadPrefs();
  applyAccent();
  applyWallpaper();
  applyDockPrefs();
  applyTheme();
  applyBrightness();
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function () { if (prefs.theme === 'auto') applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
}

/* ---- js/components/ui.js ---- */
// ===== SHARED UI HELPERS: SF-style symbols =====
var SYM_PATHS = {
  map:     '<path d="M8 14.5s4.6-4.2 4.6-8A4.6 4.6 0 003.4 6.5c0 3.8 4.6 8 4.6 8z" stroke-width="1.4"/><circle cx="8" cy="6.5" r="1.6" stroke-width="1.3"/>',
  chevL:   '<path d="M10 3.5L5.5 8l4.5 4.5" stroke-width="1.7"/>',
  chevR:   '<path d="M6 3.5L10.5 8 6 12.5" stroke-width="1.7"/>',
  chevDown:'<path d="M3.5 6l4.5 4.5L12.5 6" stroke-width="1.6"/>',
  search:  '<circle cx="6.8" cy="6.8" r="4.6" stroke-width="1.5"/><path d="M10.3 10.3l3.9 3.9" stroke-width="1.5"/>',
  grid:    '<rect x="2" y="2" width="5" height="5" rx="1.2" stroke-width="1.3"/><rect x="9" y="2" width="5" height="5" rx="1.2" stroke-width="1.3"/><rect x="2" y="9" width="5" height="5" rx="1.2" stroke-width="1.3"/><rect x="9" y="9" width="5" height="5" rx="1.2" stroke-width="1.3"/>',
  list:    '<path d="M5.5 4h8.5M5.5 8h8.5M5.5 12h8.5" stroke-width="1.5"/><circle cx="2.6" cy="4" r=".6" fill="currentColor"/><circle cx="2.6" cy="8" r=".6" fill="currentColor"/><circle cx="2.6" cy="12" r=".6" fill="currentColor"/>',
  gallery: '<rect x="1.8" y="2.5" width="12.4" height="7" rx="1.4" stroke-width="1.3"/><rect x="2.6" y="11.6" width="2.6" height="2" rx=".5" stroke-width="1.1"/><rect x="6.7" y="11.6" width="2.6" height="2" rx=".5" stroke-width="1.1"/><rect x="10.8" y="11.6" width="2.6" height="2" rx=".5" stroke-width="1.1"/>',
  share:   '<path d="M8 1.8v8.2M5.2 4.4L8 1.7l2.8 2.7" stroke-width="1.5"/><path d="M4.2 7H3.6A1.1 1.1 0 002.5 8.1v5a1.1 1.1 0 001.1 1.1h8.8a1.1 1.1 0 001.1-1.1v-5A1.1 1.1 0 0012.4 7h-.6" stroke-width="1.4"/>',
  plus:    '<path d="M8 2.5v11M2.5 8h11" stroke-width="1.6"/>',
  xmark:   '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke-width="1.6"/>',
  reload:  '<path d="M13.2 8A5.2 5.2 0 113.9 4.6" stroke-width="1.5"/><path d="M3.6 1.8v3.2h3.2" stroke-width="1.5"/>',
  lock:    '<rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor" stroke="none"/><path d="M5.2 7V5.2a2.8 2.8 0 015.6 0V7" stroke-width="1.5"/>',
  sidebar: '<rect x="1.8" y="2.8" width="12.4" height="10.4" rx="2" stroke-width="1.3"/><path d="M6 3v10" stroke-width="1.3"/>',
  folder:  '<path d="M1.8 4.6A1.6 1.6 0 013.4 3h2.7l1.4 1.6h5.1a1.6 1.6 0 011.6 1.6v5.2a1.6 1.6 0 01-1.6 1.6H3.4a1.6 1.6 0 01-1.6-1.6V4.6z" stroke-width="1.3"/>',
  doc:     '<path d="M4 1.8h5l3.2 3.2v8A1.2 1.2 0 0111 14.2H4A1.2 1.2 0 012.8 13V3A1.2 1.2 0 014 1.8z" stroke-width="1.3"/><path d="M9 1.8V5h3.2" stroke-width="1.3"/>',
  apps:    '<path d="M3 2.6h3.4v3.4H3zM9.6 2.6H13v3.4H9.6zM3 9.4h3.4v3.4H3zM9.6 9.4H13v3.4H9.6z" stroke-width="1.3"/>',
  globe:   '<circle cx="8" cy="8" r="6.2" stroke-width="1.3"/><ellipse cx="8" cy="8" rx="2.7" ry="6.2" stroke-width="1.2"/><path d="M1.9 8h12.2" stroke-width="1.2"/>',
  send:    '<path d="M14 2L2.2 6.7l4.1 1.6 1.6 4.1L14 2z" stroke-width="1.4"/><path d="M6.3 8.3L14 2" stroke-width="1.3"/>',
  compose: '<path d="M8.5 2.5H4A1.6 1.6 0 002.4 4.1v7.8A1.6 1.6 0 004 13.5h7.8a1.6 1.6 0 001.6-1.6V7.5" stroke-width="1.3"/><path d="M12.6 1.9a1.3 1.3 0 011.9 1.9L8.4 9.9l-2.6.7.7-2.6 6.1-6.1z" stroke-width="1.3"/>',
  clock:   '<circle cx="8" cy="8" r="6.2" stroke-width="1.3"/><path d="M8 4.4V8l2.4 1.6" stroke-width="1.3"/>',
  star:    '<path d="M8 1.9l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.1 4.4 13l.7-4L2.2 6.2l4-.6L8 1.9z" stroke-width="1.2"/>',
  link:    '<path d="M6.8 9.2a2.7 2.7 0 003.8 0l2.2-2.2a2.7 2.7 0 00-3.8-3.8l-.8.8" stroke-width="1.4"/><path d="M9.2 6.8a2.7 2.7 0 00-3.8 0L3.2 9a2.7 2.7 0 003.8 3.8l.8-.8" stroke-width="1.4"/>',
  person:  '<circle cx="8" cy="5.4" r="2.8" stroke-width="1.3"/><path d="M2.8 14c.6-2.7 2.6-4.2 5.2-4.2s4.6 1.5 5.2 4.2" stroke-width="1.3"/>',
  book:    '<path d="M2 3.2c1.9-.7 4-.5 6 .7 2-1.2 4.1-1.4 6-.7v9c-1.9-.7-4-.5-6 .7-2-1.2-4.1-1.4-6-.7v-9z" stroke-width="1.3"/><path d="M8 3.9v9" stroke-width="1.2"/>',
  mail:    '<rect x="1.8" y="3" width="12.4" height="10" rx="2" stroke-width="1.3"/><path d="M2.4 4.2L8 8.8l5.6-4.6" stroke-width="1.3"/>',
  briefcase:'<rect x="1.8" y="4.6" width="12.4" height="8.8" rx="1.8" stroke-width="1.3"/><path d="M5.6 4.6V3.4A1.2 1.2 0 016.8 2.2h2.4a1.2 1.2 0 011.2 1.2v1.2M1.8 8.4h12.4" stroke-width="1.3"/>',
  cap:     '<path d="M8 3L1.6 6.2 8 9.4l6.4-3.2L8 3z" stroke-width="1.3"/><path d="M4 7.9v3c0 .9 1.8 1.8 4 1.8s4-.9 4-1.8v-3" stroke-width="1.3"/>',
  wrench:  '<path d="M9.4 2.4a3.6 3.6 0 00-3.2 4.9L2.4 11.1a1.4 1.4 0 002 2l3.8-3.8a3.6 3.6 0 004.9-3.2l-2.2 2.2-1.9-.5-.5-1.9 2.2-2.2c-.4-.2-.8-.3-1.3-.3z" stroke-width="1.2"/>',
  paint:   '<path d="M8 1.8a6.2 6.2 0 100 12.4c1 0 1.4-.7 1.2-1.4-.3-1 .3-1.8 1.3-1.8h1.4a2.4 2.4 0 002.2-2.5C14 5.2 11.4 1.8 8 1.8z" stroke-width="1.3"/><circle cx="5" cy="7" r=".9" fill="currentColor" stroke="none"/><circle cx="7.8" cy="4.8" r=".9" fill="currentColor" stroke="none"/><circle cx="10.8" cy="6" r=".9" fill="currentColor" stroke="none"/>',
  pin:     '<path d="M8 14.2s4.4-3.9 4.4-7.4a4.4 4.4 0 10-8.8 0C3.6 10.3 8 14.2 8 14.2z" stroke-width="1.3"/><circle cx="8" cy="6.8" r="1.5" stroke-width="1.2"/>',
  download:'<path d="M8 2v8.2M4.8 7.2L8 10.4l3.2-3.2" stroke-width="1.5"/><path d="M2.6 12.2v.4a1.2 1.2 0 001.2 1.2h8.4a1.2 1.2 0 001.2-1.2v-.4" stroke-width="1.4"/>',
  arrowUpRight:'<path d="M5 11l6-6M5.8 5H11v5.2" stroke-width="1.5"/>',
  info:    '<circle cx="8" cy="8" r="6.2" stroke-width="1.3"/><path d="M8 7.2v4M8 4.9v.1" stroke-width="1.6"/>',
  display: '<rect x="1.8" y="2.4" width="12.4" height="8.4" rx="1.6" stroke-width="1.3"/><path d="M5.6 13.6h4.8M8 10.8v2.8" stroke-width="1.3"/>',
  sun:     '<circle cx="8" cy="8" r="2.8" stroke-width="1.3"/><path d="M8 1.4v1.6M8 13v1.6M1.4 8H3M13 8h1.6M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M3.3 12.7l1.1-1.1M11.6 4.4l1.1-1.1" stroke-width="1.3"/>',
  dock:    '<rect x="1.8" y="2.4" width="12.4" height="11.2" rx="2" stroke-width="1.3"/><path d="M4.4 11.2h7.2" stroke-width="1.6"/>',
  check:   '<path d="M3.2 8.4l3 3 6.6-7" stroke-width="1.8"/>'
};

function sym(name, size, extra) {
  var p = SYM_PATHS[name] || '';
  var s = size || 16;
  return '<svg class="sym sym-' + name + (extra ? ' ' + extra : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
}

function appIconSrc(id) { return 'assets/images/macOS/' + APPS[id].icon; }

function el(html) {
  var t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
}

// Tech name → chip with its logo (paths come from techLogo in ../../assets/js/projects/lookup.js)
function techChip(t) {
  var src = typeof techLogo === 'function' ? techLogo(t) : '';
  var icon = src ? '<img loading="lazy" decoding="async"' + (TECH_META[t].ink ? ' class="ink"' : '') + ' src="' + ROOT + src + '" alt="" width="14" height="14">' : '<i class="mono">' + esc(t.charAt(0)) + '</i>';
  return '<span class="chip">' + icon + esc(t) + '</span>';
}

function siteKeyFor(url) {
  return String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/^www\./, '').replace(/#.*$/, '');
}

/* ---- js/components/folder-icon.js ---- */
/* Coloured macOS-style folder icons with an embossed glyph (replaces emoji tiles for playgrounds and links).
 * folderIcon(c1, c2, glyphKey) -> inline SVG string. glyphKey: key of FOLDER_GLYPHS, or 'text:X' for a bold letter. */
var FOLDER_GLYPHS = {
  gears: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.6"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  database: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.4 3.2 3.4 14.8 0 18M12 3c-3.4 3.2-3.4 14.8 0 18"/>',
  cycle: '<path d="M20 11a8 8 0 00-14-4.5L4 9M4 4v5h5"/><path d="M4 13a8 8 0 0014 4.5L20 15M20 20v-5h-5"/>',
  network: '<circle cx="12" cy="5" r="2.3"/><circle cx="5" cy="18" r="2.3"/><circle cx="19" cy="18" r="2.3"/><path d="M12 7.3v4.2M12 11.5L6.4 16M12 11.5l5.6 4.5"/>',
  gauge: '<path d="M3.5 17.5a8.5 8.5 0 1117 0"/><path d="M12 17.5l4.2-6"/><circle cx="12" cy="17.5" r="1.3"/>',
  grid: '<path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17"/>',
  sparkles: '<path d="M11 3.5l1.9 5.4 5.4 1.9-5.4 1.9L11 18.1l-1.9-5.4L3.7 10.8l5.4-1.9z"/><path d="M18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'
};
var LAB_GLYPH = { 'js-visualizer': 'gears', 'mongo-architect': 'database', 'stack-vs-heap': 'cube', 'earth-axis': 'globe', 'mern-lifecycle': 'cycle', 'osi-model': 'network', 'devops-tycoon': 'gauge', 'kinetic-xox': 'grid', 'attention-sandbox': 'sparkles' };
var _fiN = 0;

function folderIcon(c1, c2, glyph) {
  var id = 'fi' + (++_fiN);
  var g = FOLDER_GLYPHS[glyph];
  var mark = g
    ? '<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">' + g + '</g>'
    : '<text x="12" y="17.2" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor" stroke="none" font-family="-apple-system,system-ui,sans-serif">' + String(glyph || '').replace('text:', '').replace(/[<&]/g, '') + '</text>';
  var back = 'M10 20a8 8 0 018-8h25.5c2.4 0 4.6 1 6.2 2.7L57 22h53a8 8 0 018 8v58a8 8 0 01-8 8H18a8 8 0 01-8-8z';
  var front = 'M10 40a8 8 0 018-8h92a8 8 0 018 8v48a8 8 0 01-8 8H18a8 8 0 01-8-8z';
  return '<svg class="fi" viewBox="0 0 128 108" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c2 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="' + back + '" fill="url(#' + id + 'b)"/><path d="' + back + '" fill="#000" opacity=".28"/>' +
    '<rect x="18" y="26" width="92" height="14" rx="3" fill="#fff" opacity=".85"/><rect x="14" y="30" width="100" height="14" rx="3" fill="#fff" opacity=".95"/>' +
    '<path d="' + front + '" fill="url(#' + id + 'f)"/><path d="' + front + '" fill="url(#' + id + 's)"/>' +
    '<path d="M18.5 32.6h91" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>' +
    '<g transform="translate(43.6 52.4) scale(1.7)" style="color:#000;opacity:.22;stroke:#000">' + mark + '</g>' +
    '<g transform="translate(43.6 51.2) scale(1.7)" style="color:#fff;stroke:#fff;opacity:.95">' + mark + '</g>' +
    '</svg>';
}
function labFolder(l) { return folderIcon(l.c1, l.c2, LAB_GLYPH[l.id] || 'link'); }

/* ---- js/components/control-center.js ---- */
// ===== CONTROL CENTER & NOTIFICATIONS =====
var ccOpen = false;

function toggleControlCenter() {
  var cc = document.getElementById('control-center');
  if (!cc) return;
  ccOpen = !ccOpen;
  if (ccOpen && typeof closeStatusPop === 'function') closeStatusPop();
  cc.classList.toggle('open', ccOpen);
  var btn = document.getElementById('mb-cc');
  if (btn) btn.classList.toggle('active', ccOpen);
}

function closeControlCenter() { if (ccOpen) toggleControlCenter(); }

function initControlCenter() {
  var proj = document.getElementById('cc-projects-sub');
  if (proj && typeof PROJECTS !== 'undefined') proj.textContent = PROJECTS.length + ' Production';
  var labs = document.getElementById('cc-labs-sub');
  if (labs && typeof LABS !== 'undefined') labs.textContent = LABS.length + ' Playgrounds';
}

function iconMarkup(icon) {
  if (/\.(png|jpe?g|svg|webp)$/i.test(icon || '')) return '<img src="' + icon + '" alt="">';
  return icon || '';
}

function showNotification(icon, app, title, msg) {
  var stack = document.getElementById('notification-stack');
  if (!stack) return;
  var n = document.createElement('div');
  n.className = 'notif';
  n.innerHTML =
    '<div class="notif-icon">' + iconMarkup(icon) + '</div>' +
    '<div class="notif-content">' +
      '<div class="notif-head"><span class="notif-app">' + app + '</span><span class="notif-time">now</span></div>' +
      '<div class="notif-title">' + title + '</div>' +
      '<div class="notif-msg">' + msg + '</div>' +
    '</div>' +
    '<button class="notif-close" aria-label="Dismiss" onclick="dismissNotification(this)"><svg width="8" height="8" viewBox="0 0 10 10" fill="none"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>';
  stack.appendChild(n);
  while (stack.children.length > 3) stack.removeChild(stack.firstChild);
  n._t = setTimeout(function () { dismissNotification(n.querySelector('.notif-close')); }, 5000);
  n.addEventListener('mouseenter', function () { clearTimeout(n._t); });
  n.addEventListener('mouseleave', function () { n._t = setTimeout(function () { dismissNotification(n.querySelector('.notif-close')); }, 2500); });
}

function dismissNotification(btn) {
  var notif = btn ? btn.closest('.notif') : null;
  if (!notif || notif.classList.contains('dismissing')) return;
  clearTimeout(notif._t);
  notif.classList.add('dismissing');
  setTimeout(function () { if (notif.parentNode) notif.parentNode.removeChild(notif); }, 320);
}

/* Small bottom-center HUD toast (used for "Copied", etc.) */
function showToast(text) {
  var t = document.getElementById('success-toast');
  if (!t) return;
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
}

function copyText(text, label) {
  var done = function () { showToast(label || 'Copied to clipboard'); };
  if (navigator.clipboard && window.isSecureContext !== false) {
    navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); done(); });
  } else { legacyCopy(text); done(); }
}

function legacyCopy(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) { /* ignore */ }
  document.body.removeChild(ta);
}

/* ---- js/components/menubar/status.js ---- */
/* Status items and their popovers. */
/* ---------- Wi-Fi & Battery popovers (real values where the browser exposes them) ---------- */
var battRef = null, statusKind = null;

function closeStatusPop() {
  var pop = document.getElementById('status-pop');
  if (pop) pop.classList.remove('open');
  document.querySelectorAll('[data-pop].active').forEach(function (b) { b.classList.remove('active'); });
  statusKind = null;
}

function toggleStatusPop(kind) {
  if (statusKind === kind) { closeStatusPop(); return; }
  closeAllMenus();
  if (typeof closeControlCenter === 'function') closeControlCenter();
  statusKind = kind;
  var btn = document.querySelector('[data-pop="' + kind + '"]');
  if (btn) btn.classList.add('active');
  renderStatusPop();
  var pop = document.getElementById('status-pop');
  if (pop && btn) {
    var r = btn.getBoundingClientRect();
    pop.style.right = Math.max(8, window.innerWidth - r.right - 4) + 'px';
    pop.classList.add('open');
  }
}

function fmtDuration(s) {
  if (!isFinite(s) || s <= 0) return '';
  var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  if (m === 60) { h += 1; m = 0; }
  return (h ? h + ' h ' : '') + m + ' min';
}

function renderStatusPop() {
  var pop = document.getElementById('status-pop');
  if (!pop || !statusKind) return;
  var open = function (code) { return 'onclick="closeStatusPop();' + code + '"'; };
  if (statusKind === 'wifi') {
    var on = navigator.onLine, c = navigator.connection || {};
    var detail = [c.effectiveType ? String(c.effectiveType).toUpperCase() : '', c.downlink ? c.downlink + ' Mbps' : '', c.rtt ? c.rtt + ' ms latency' : ''].filter(Boolean).join(' · ');
    pop.innerHTML = '<div class="sp-head"><b>Wi-Fi</b><span class="sp-badge ' + (on ? 'ok' : 'off') + '">' + (on ? 'Connected' : 'Not connected') + '</span></div>' +
      '<div class="sp-row"><span class="sp-ico ' + (on ? 'on' : '') + '">' + sym('map', 15) + '</span><div><b>' + (on ? 'Internet reachable' : 'No internet connection') + '</b><i>' + (detail || (on ? 'Your browser reports an active connection' : 'Reconnect to load live content')) + '</i></div></div>' +
      '<div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Network Settings…</button>';
  } else {
    var b = battRef;
    if (!b) {
      pop.innerHTML = '<div class="sp-head"><b>Battery</b></div><div class="sp-row"><div><b>Not available</b><i>This browser doesn’t share battery information with web pages.</i></div></div><div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Battery Settings…</button>';
    } else {
      var pct = Math.round(b.level * 100), left = b.charging ? fmtDuration(b.chargingTime) : fmtDuration(b.dischargingTime);
      pop.innerHTML = '<div class="sp-head"><b>Battery</b><span class="sp-pct">' + pct + '%</span></div>' +
        '<div class="sp-bar"><i class="' + (b.charging ? 'chg' : pct <= 20 ? 'low' : '') + '" style="width:' + pct + '%"></i></div>' +
        '<div class="sp-kv"><span>Power Source</span><b>' + (b.charging ? 'Power Adapter' : 'Battery') + '</b></div>' +
        '<div class="sp-kv"><span>' + (b.charging ? 'Until full' : 'Time remaining') + '</span><b>' + (left || (b.charging && pct === 100 ? 'Fully charged' : 'Calculating…')) + '</b></div>' +
        '<div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Battery Settings…</button>';
    }
  }
}

/* ---------- Battery & network (real values where the browser exposes them) ---------- */
function initStatusItems() {
  var apply = function (b) {
    battRef = b;
    if (statusKind === 'battery') renderStatusPop();
    var fill = document.getElementById('battery-fill');
    var wrap = document.getElementById('mb-battery');
    var pct = Math.round(b.level * 100);
    if (fill) fill.setAttribute('width', Math.max(1.5, 14 * b.level).toFixed(1));
    if (wrap) {
      wrap.title = 'Battery: ' + pct + '%' + (b.charging ? ' · Charging' : '');
      wrap.classList.toggle('charging', !!b.charging);
      wrap.classList.toggle('low', pct <= 20 && !b.charging);
    }
  };
  if (navigator.getBattery) {
    navigator.getBattery().then(function (b) {
      apply(b);
      ['levelchange', 'chargingchange'].forEach(function (ev) { b.addEventListener(ev, function () { apply(b); }); });
    }).catch(function () {});
  }
  var wifi = document.getElementById('mb-wifi');
  var net = function () {
    if (statusKind === 'wifi') renderStatusPop();
    if (!wifi) return;
    wifi.classList.toggle('offline', !navigator.onLine);
    wifi.title = navigator.onLine ? 'Wi-Fi: Connected' : 'Wi-Fi: Not Connected';
  };
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  net();
}

/* ---- js/components/menubar/menus.js ---- */
/* The menus. */
/* ---------- Menus ---------- */
function closeAllMenus() {
  document.querySelectorAll('.dropdown.open').forEach(function (d) { d.classList.remove('open'); });
  document.querySelectorAll('.mb-item.active').forEach(function (i) { i.classList.remove('active'); });
  openMenuEl = null;
  closeStatusPop();
}

function openMenu(item) {
  var menu = document.getElementById('menu-' + item.getAttribute('data-menu'));
  if (!menu) return;
  closeAllMenus();
  menu.classList.add('open');
  item.classList.add('active');
  openMenuEl = menu;
}

function renderAppMenu(id) {
  var app = APPS[id] || APPS.finder;
  var nameEl = document.getElementById('mb-appname');
  var menu = document.getElementById('menu-app');
  if (nameEl) nameEl.firstChild.nodeValue = app.name;
  if (!menu) return;
  var isDesktop = !windows.has(id);
  menu.innerHTML =
    '<div class="dd-item" data-action="about-app:' + id + '">About ' + app.name + '</div>' +
    '<div class="dd-sep"></div>' +
    '<div class="dd-item" data-action="sys-settings">Settings… <span class="dd-shortcut">⌘,</span></div>' +
    '<div class="dd-sep"></div>' +
    '<div class="dd-item' + (isDesktop ? ' disabled' : '') + '" data-action="hide:' + id + '">Hide ' + app.name + ' <span class="dd-shortcut">⌘H</span></div>' +
    '<div class="dd-item' + (isDesktop ? ' disabled' : '') + '" data-action="quit:' + id + '">Quit ' + app.name + ' <span class="dd-shortcut">⌘Q</span></div>';
}

function updateWindowMenu() {
  var list = document.getElementById('menu-window-list');
  if (!list) return;
  var html = '';
  windows.forEach(function (w) {
    var app = APPS[w.id];
    html += '<div class="dd-item" data-action="focus:' + w.id + '"><span class="dd-check">' + (w.id === activeApp ? '✓' : '') + '</span>' + app.name + '</div>';
  });
  list.innerHTML = html ? '<div class="dd-sep"></div>' + html : '';
}

/* ---- js/components/menubar/actions.js ---- */
/* What every menu item does. */
/* ---------- Action router ---------- */
function handleAction(action) {
  var param = null;
  var ix = action.indexOf(':');
  if (ix > -1) { param = action.slice(ix + 1); action = action.slice(0, ix); }

  switch (action) {
    case 'about-mac': openOrFocusWindow('settings', { pane: 'about' }); break;
    case 'about-app':
      if (param === 'finder' || !APPS[param]) openOrFocusWindow('settings', { pane: 'about' });
      else openOrFocusWindow('notes', { note: 'about' });
      break;
    case 'sys-settings': openOrFocusWindow('settings'); break;
    case 'toggle-theme': toggleTheme(); break;
    case 'sleep': sleepScreen(); break;
    case 'restart': restartSystem(); break;
    case 'shutdown': shutdownSystem(); break;
    case 'lock': openLockScreen(); break;
    case 'main-portfolio': goClassic(); break;
    case 'new-finder': openOrFocusWindow('finder'); break;
    case 'new-tab': openOrFocusWindow('safari', { newTab: true }); break;
    case 'close-win': closeTopWindow(); break;
    case 'close-all': windows.forEach(function (w) { closeWindow(w.id); }); break;
    case 'minimize-win': minimizeTopWindow(); break;
    case 'zoom-win': toggleMaximize(); break;
    case 'tile-win': tileAllWindows(); break;
    case 'bring-front': windows.forEach(function (w) { if (w.minimized) restoreWindow(w.id); else focusWindow(w.id); }); break;
    case 'macos-help':
      openOrFocusWindow('terminal');
      setTimeout(function () { if (typeof termRun === 'function') termRun('help'); }, 160);
      break;
    case 'shortcuts': showShortcuts(); break;
    case 'about-jb': openOrFocusWindow('notes', { note: 'about' }); break;
    case 'show-sidebar': openOrFocusWindow('finder', { toggle: 'sidebar' }); break;
    case 'view-icons': openOrFocusWindow('finder', { view: 'icons' }); break;
    case 'view-list': openOrFocusWindow('finder', { view: 'list' }); break;
    case 'view-gallery': openOrFocusWindow('finder', { view: 'gallery' }); break;
    case 'fullscreen':
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      break;
    case 'open-terminal': openOrFocusWindow('terminal'); break;
    case 'get-info': openOrFocusWindow('notes', { note: 'about' }); break;
    case 'change-wallpaper':
      var wp = cycleWallpaper();
      showNotification('assets/images/macOS/setings.png', 'System Settings', 'Wallpaper changed', wp.name);
      break;
    case 'open': openOrFocusWindow(param); break;
    case 'focus': openOrFocusWindow(param); break;
    case 'hide': hideApp(param); break;
    case 'quit': quitApp(param); break;
    case 'edit':
      try { document.execCommand(param); } catch (e) { /* unsupported */ }
      break;
    case 'resume': window.open(PERSON.resume, '_blank'); break;
  }
}

/* ---- js/components/menubar.js ---- */
// ===== MENU BAR & SYSTEM MENUS =====
var openMenuEl = null;
var lastClockDay = -1, lastClockKey = '';

function pad2(x) { return x < 10 ? '0' + x : '' + x; }

function updateClock() {
  var now = new Date();
  var key = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate() + ' ' + now.getHours() + ':' + now.getMinutes();
  if (key === lastClockKey) return; // nothing visible changes between minutes: don't touch the DOM (repaints made the bar blink)
  lastClockKey = key;
  var h = now.getHours(), m = now.getMinutes();
  var h12 = h % 12 || 12;
  var ampm = h >= 12 ? 'PM' : 'AM';
  var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var el = document.getElementById('mb-clock');
  if (el) el.textContent = days[now.getDay()].slice(0, 3) + ' ' + months[now.getMonth()].slice(0, 3) + ' ' + now.getDate() + ' ' + h12 + ':' + pad2(m) + ' ' + ampm;

  var longDate = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + now.getDate();
  var set = function (id, text) { var n = document.getElementById(id); if (n) n.textContent = text; };
  set('cc-time', h12 + ':' + pad2(m));
  set('cc-date', longDate);
  set('lock-time', h12 + ':' + pad2(m));
  set('lock-date', longDate);

  if (lastClockDay !== now.getDate()) {
    lastClockDay = now.getDate();
    if (typeof renderWidgets === 'function') renderWidgets();
  }
}

function initMenuBar() {
  var items = document.querySelectorAll('.mb-item[data-menu]');
  items.forEach(function (item) {
    item.addEventListener('click', function (e) {
      if (e.target.closest('.dropdown')) return; // clicks inside a dropdown are handled by the router
      e.stopPropagation();
      if (item.classList.contains('active')) closeAllMenus();
      else openMenu(item);
    });
    // Native: once a menu is open, hovering a neighbouring title switches to it.
    item.addEventListener('mouseenter', function () {
      if (openMenuEl && !item.classList.contains('active')) openMenu(item);
    });
  });

  // Delegated so dynamically rendered items (app menu, window list) work too.
  document.addEventListener('click', function (e) {
    var it = e.target.closest ? e.target.closest('.dd-item[data-action]') : null;
    if (!it || it.classList.contains('disabled')) return;
    e.stopPropagation();
    var action = it.getAttribute('data-action');
    closeAllMenus();
    if (typeof contextMenuClose === 'function') contextMenuClose();
    handleAction(action);
  });

  // Keep focus (and text selection) in the page while using the Edit menu.
  document.querySelectorAll('.dropdown, .cm-panel').forEach(function (d) { d.addEventListener('mousedown', function (e) { e.preventDefault(); }); });

  renderAppMenu('finder');
  initStatusItems();
}

/* ---- js/components/dock.js ---- */
// ===== DOCK CONTROLLER =====
// Parabolic magnification: each icon scales by its distance from the cursor.
var dockRaf = 0;

function dockMagnify(e) {
  if (typeof prefs !== 'undefined' && !prefs.dockMag) return;
  var x = e.clientX;
  if (dockRaf) cancelAnimationFrame(dockRaf);
  dockRaf = requestAnimationFrame(function () {
    var dock = document.getElementById('dock');
    if (!dock) return;
    var maxScale = 1.7, radius = 120;
    dock.querySelectorAll('.dock-item').forEach(function (item) {
      var wrap = item.querySelector('.dock-icon-wrap');
      if (!wrap) return;
      var rect = item.getBoundingClientRect();
      var dist = Math.abs(x - (rect.left + rect.width / 2));
      var t = Math.max(0, 1 - dist / radius);
      // cosine falloff feels closer to the real dock than a quadratic
      var scale = 1 + (maxScale - 1) * (Math.cos((1 - t) * Math.PI) + 1) / 2 * (t > 0 ? 1 : 0);
      item.style.setProperty('--dock-item-scale', scale.toFixed(3));
    });
  });
}

function dockReset() {
  if (dockRaf) cancelAnimationFrame(dockRaf);
  var dock = document.getElementById('dock');
  if (!dock) return;
  dock.querySelectorAll('.dock-item').forEach(function (item) { item.style.setProperty('--dock-item-scale', '1'); });
}

function updateDockDot(id, visible) {
  var dot = document.getElementById('dot-' + id);
  if (dot) dot.classList.toggle('visible', !!visible);
  var item = document.getElementById('dock-' + id);
  if (item && !visible) item.classList.remove('is-minimized', 'is-active');
}

function dockBounce(id) {
  var item = document.getElementById('dock-' + id);
  var wrap = item && item.querySelector('.dock-icon-wrap');
  if (!wrap) return;
  wrap.classList.remove('dock-bounce');
  void wrap.offsetWidth;
  wrap.classList.add('dock-bounce');
  setTimeout(function () { wrap.classList.remove('dock-bounce'); }, 900);
}

function initDock() {
  var dock = document.getElementById('dock');
  if (!dock) return;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    dock.addEventListener('mousemove', dockMagnify);
    dock.addEventListener('mouseleave', dockReset);
  }
}

/* ---- js/components/spotlight/entries.js ---- */
/* Spotlight: everything it can find. */
function spotlightIndex() {
  var idx = [];
  Object.keys(APPS).forEach(function (id) {
    if (id === 'textedit') return;
    var a = APPS[id];
    idx.push({ group: 'Applications', name: a.name, desc: 'Application', img: 'assets/images/macOS/' + a.icon, keys: a.name, run: function () { openOrFocusWindow(id); } });
  });
  PROJECTS.forEach(function (p) {
    idx.push({ group: 'Projects', name: p.name, desc: p.category + ' · ' + p.kind, img: p.thumb, keys: [p.name, p.category, p.kind, p.role, p.domain, p.tech.join(' '), p.keywords.join(' ')].join(' '), run: function () { openOrFocusWindow('finder', { project: p.id }); } });
  });
  LABS.forEach(function (l) {
    idx.push({ group: 'Playgrounds', name: l.name, desc: l.topic + ' · Interactive playground', glyph: l.glyph, gid: l.id, c1: l.c1, c2: l.c2, keys: [l.name, l.topic, l.desc].join(' '), run: function () { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace(/\/$/, '') }); } });
  });
  ARTICLES.forEach(function (a) {
    idx.push({ group: 'Writing', name: a.title, desc: a.topic + ' · ' + a.source, img: a.cover, keys: [a.title, a.topic, a.desc].join(' '), run: function () { openOrFocusWindow('books', { article: a.id }); } });
  });
  TESTIMONIALS.forEach(function (t, i) {
    idx.push({ group: 'Messages', name: t.name, desc: t.role + ', ' + t.org, img: t.logo, keys: [t.name, t.org, t.role].join(' '), run: function () { openOrFocusWindow('messages', { chat: i }); } });
  });
  EXPERIENCE.forEach(function (x) {
    idx.push({ group: 'Notes', name: x.role + ' — ' + x.company, desc: x.period, img: x.logo, keys: [x.role, x.company].join(' '), run: function () { openOrFocusWindow('notes', { note: 'experience' }); } });
  });
  SKILLS.development.concat(SKILLS.design).forEach(function (s) {
    idx.push({ group: 'Skills', name: s[0], desc: 'Tools & technologies', img: skillIcon(s[1]), keys: s[0], run: function () { openOrFocusWindow('notes', { note: 'skills' }); } });
  });
  idx.push(
    { group: 'Actions', name: 'Switch to Dark Mode', desc: 'Appearance', sym: '🌙', keys: 'dark mode appearance theme night', run: function () { setThemePref('dark'); } },
    { group: 'Actions', name: 'Switch to Light Mode', desc: 'Appearance', sym: '☀️', keys: 'light mode appearance theme day', run: function () { setThemePref('light'); } },
    { group: 'Actions', name: 'Change Wallpaper', desc: 'System Settings', sym: '🖼️', keys: 'wallpaper background desktop', run: function () { handleAction('change-wallpaper'); } },
    { group: 'Actions', name: 'Download Resume', desc: 'PDF · Jothibasu_New.pdf', sym: '📄', keys: 'resume cv download pdf', run: function () { window.open(PERSON.resume, '_blank'); } },
    { group: 'Actions', name: 'Send an Email', desc: PERSON.email, sym: '✉️', keys: 'email contact hire mail message reach', run: function () { openOrFocusWindow('mail'); } },
    { group: 'Actions', name: 'Lock Screen', desc: 'System', sym: '🔒', keys: 'lock screen sleep', run: function () { openLockScreen(); } },
    { group: 'Actions', name: 'Switch to Classic View', desc: 'jothibasuofficial.github.io', sym: '🏠', keys: 'portfolio home main website', run: function () { goClassic(); } },
    { group: 'Actions', name: 'GitHub', desc: 'github.com/jothibasuofficial', sym: '🐙', keys: 'github code source', run: function () { window.open(PERSON.links.github, '_blank'); } },
    { group: 'Actions', name: 'GitHub (Smart Audit)', desc: 'github.com/jothibasu-smartaudit', sym: '🐙', keys: 'github work smart audit code source', run: function () { window.open(PERSON.links.githubWork, '_blank'); } },
    { group: 'Actions', name: 'LinkedIn', desc: 'linkedin.com/in/jothibasuofficial', sym: '💼', keys: 'linkedin network profile', run: function () { window.open(PERSON.links.linkedin, '_blank'); } }
  );
  return idx;
}

/* ---- js/components/spotlight/results.js ---- */
/* Spotlight: the search and its results. */
function srIcon(it) {
  if (it.img) return '<span class="sr-icon"><img src="' + it.img + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></span>';
  if (it.glyph) return '<span class="sr-icon sr-folder">' + folderIcon(it.c1, it.c2, LAB_GLYPH[it.gid] || 'link') + '</span>';
  return '<span class="sr-icon sr-sym">' + (it.sym || '') + '</span>';
}

function safeCalc(q) {
  var expr = q.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/,/g, '');
  if (!/^[\d\s+\-*/().%]+$/.test(expr.replace(/\*\*/g, '*')) || !/[+\-*/%]/.test(expr.replace(/^\s*-/, '')) || !/\d/.test(expr)) return null;
  try {
    var v = Function('"use strict";return (' + expr + ')')();
    if (typeof v !== 'number' || !isFinite(v)) return null;
    return Math.round(v * 1e10) / 1e10;
  } catch (e) { return null; }
}

function spotlightSearch(raw) {
  if (!SPOT_INDEX) SPOT_INDEX = spotlightIndex();
  var q = (raw || '').toLowerCase().trim();
  var results = document.getElementById('spotlight-results');
  if (!results) return;
  var panel = document.querySelector('.spotlight-panel');
  spotlightItems = [];
  spotlightFocused = 0;
  var groups = [], order = {};
  var add = function (it) {
    if (!order.hasOwnProperty(it.group)) { order[it.group] = groups.length; groups.push({ title: it.group, items: [] }); }
    groups[order[it.group]].items.push(it);
  };

  var calc = q ? safeCalc(q) : null;
  if (calc !== null) add({ group: 'Calculator', name: String(calc), desc: raw.trim() + ' =', sym: '🧮', big: true, run: function () { copyText(String(calc), 'Result copied'); } });

  if (!q) {
    var ids = ['finder', 'notes', 'messages', 'safari'];
    SPOT_INDEX.forEach(function (it) { if (it.group === 'Applications' && ids.indexOf(it.name.toLowerCase()) > -1) add(Object.assign({}, it, { group: 'Suggestions' })); });
    SPOT_INDEX.filter(function (it) { return it.name === 'Download Resume' || it.name === 'Send an Email' || it.name === 'Switch to Dark Mode'; }).forEach(function (it) { add(Object.assign({}, it, { group: 'Suggestions' })); });
  } else {
    var terms = q.split(/\s+/);
    var scored = [];
    SPOT_INDEX.forEach(function (it) {
      var name = it.name.toLowerCase(), hay = (name + ' ' + (it.keys || '') + ' ' + it.desc).toLowerCase();
      if (!terms.every(function (t) { return hay.indexOf(t) > -1; })) return;
      var s = 0;
      if (name === q) s += 100;
      if (name.indexOf(q) === 0) s += 60;
      if (name.indexOf(q) > -1) s += 30;
      if (it.group === 'Applications') s += 12;
      if (it.group === 'Projects') s += 6;
      scored.push({ it: it, s: s });
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    scored.slice(0, 14).forEach(function (r) { add(r.it); });
  }

  var html = '';
  groups.forEach(function (g) {
    html += '<div class="sr-section"><div class="sr-section-title">' + g.title + '</div>';
    g.items.slice(0, 5).forEach(function (it) {
      var i = spotlightItems.length;
      spotlightItems.push(it.run);
      html += '<div class="sr-item' + (i === 0 ? ' focused' : '') + (it.big ? ' calc' : '') + '" data-idx="' + i + '" onclick="spotlightActivate(' + i + ')" onmousemove="spotlightHover(' + i + ')">' +
        srIcon(it) + '<div class="sr-text"><div class="sr-item-name">' + esc(it.name) + '</div><div class="sr-item-desc">' + esc(it.desc) + '</div></div>' +
        '<span class="sr-return">↩</span></div>';
    });
    html += '</div>';
  });
  if (!html) html = '<div class="sr-empty">No results for “' + esc(raw) + '”</div>';
  results.innerHTML = html;
  if (panel) panel.classList.toggle('has-results', !!html);
}

/* ---- js/components/spotlight.js ---- */
// ===== SPOTLIGHT SEARCH =====
// Indexes apps, projects, playgrounds, writing, skills, system actions — plus a calculator.
var spotlightOpen = false;
var spotlightFocused = 0;
var spotlightItems = [];

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

var SPOT_INDEX = null;

function openSpotlight(q) {
  var sl = document.getElementById('spotlight');
  if (!sl) return;
  closeControlCenter();
  closeAllMenus();
  sl.classList.add('open');
  spotlightOpen = true;
  var input = document.getElementById('spotlight-input');
  if (input) { input.value = q || ''; setTimeout(function () { input.focus(); }, 30); }
  spotlightSearch(q || '');
}

function closeSpotlight() {
  var sl = document.getElementById('spotlight');
  if (sl) sl.classList.remove('open');
  spotlightOpen = false;
  spotlightFocused = 0;
  spotlightItems = [];
}

function spotlightHover(i) {
  if (spotlightFocused === i) return;
  spotlightFocused = i;
  updateSpotlightFocus();
}

function spotlightActivate(idx) {
  var fn = spotlightItems[idx];
  closeSpotlight();
  if (fn) fn();
}

function updateSpotlightFocus() {
  var items = document.querySelectorAll('#spotlight-results .sr-item');
  items.forEach(function (it, i) {
    var on = i === spotlightFocused;
    it.classList.toggle('focused', on);
    if (on && it.scrollIntoView) it.scrollIntoView({ block: 'nearest' });
  });
}

function spotlightKeydown(e) {
  var n = spotlightItems.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); spotlightFocused = Math.min(spotlightFocused + 1, n - 1); updateSpotlightFocus(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); spotlightFocused = Math.max(spotlightFocused - 1, 0); updateSpotlightFocus(); }
  else if (e.key === 'Enter') { e.preventDefault(); if (n) spotlightActivate(spotlightFocused); }
  else if (e.key === 'Escape') { e.stopPropagation(); closeSpotlight(); }
}

/* ---- js/apps/finder/places.js ---- */
/* Finder: what each place holds. */
/* ---------- Data per location ---------- */
function finderBuild(loc) {
  if (loc === 'applications') {
    return Object.keys(APPS).filter(function (id) { return id !== 'textedit'; }).map(function (id) {
      return { id: id, name: APPS[id].name, sub: 'Application', kind: 'Application', img: appIconSrc(id), type: 'app', go: function () { openOrFocusWindow(id); } };
    });
  }
  if (loc === 'projects') {
    return PROJECTS.map(function (p) {
      return { id: p.id, name: p.name, sub: p.category, kind: p.kind, role: p.role, thumb: p.thumb, color: p.color, type: 'project', mobile: p.mobile, go: function () { openQuickLook(p.id); } };
    });
  }
  if (loc === 'playgrounds') {
    return LABS.map(function (l) {
      return { id: l.id, name: l.name, sub: l.topic, kind: 'Playground', desc: l.desc, glyph: l.glyph, c1: l.c1, c2: l.c2, type: 'lab', go: function () { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace(/\/$/, '') }); } };
    });
  }
  if (loc === 'documents') {
    return [
      { id: 'resume', name: 'Jothibasu_Resume.pdf', sub: 'PDF Document', kind: 'PDF', type: 'pdf', go: function () { window.open(PERSON.resume, '_blank'); } },
      { id: 'n-about', name: 'About Me', sub: 'Note', kind: 'Note', img: appIconSrc('notes'), type: 'app', go: function () { openOrFocusWindow('notes', { note: 'about' }); } },
      { id: 'n-exp', name: 'Experience', sub: 'Note', kind: 'Note', img: appIconSrc('notes'), type: 'app', go: function () { openOrFocusWindow('notes', { note: 'experience' }); } },
      { id: 'n-edu', name: 'Education', sub: 'Note', kind: 'Note', img: appIconSrc('notes'), type: 'app', go: function () { openOrFocusWindow('notes', { note: 'education' }); } }
    ];
  }
  if (loc === 'network') {
    var L = PERSON.links;
    var link = function (id, name, sub, url, c) { return { id: id, name: name, sub: sub, kind: 'Link', glyph: name.charAt(0), c1: c[0], c2: c[1], type: 'lab', go: function () { window.open(url, '_blank'); } }; };
    return [
      link('gh', 'GitHub', 'github.com/jothibasuofficial', L.github, ['#4a4a52', '#1c1c20']),
      link('gw', 'GitHub · Smart Audit', 'github.com/jothibasu-smartaudit', L.githubWork, ['#0A84FF', '#0a3f8c']),
      link('in', 'LinkedIn', 'linkedin.com/in/jothibasuofficial', L.linkedin, ['#2d8cff', '#0a66c2']),
      link('md', 'Medium', 'medium.com/@jothibasuofficial', L.medium, ['#555', '#111']),
      link('tw', 'X / Twitter', '@ImJothiBasu', L.twitter, ['#444', '#000']),
      link('fb', 'Facebook', 'Jothibasu.officialpage', L.facebook, ['#4c8dff', '#1877f2']),
      { id: 'site', name: 'Classic Portfolio', sub: 'jothibasuofficial.github.io', kind: 'Link', img: 'assets/images/macOS/portfolio.svg', type: 'app', go: function () { goClassic(); } }
    ];
  }
  return [];
}

function finderSearchAll(q) {
  var out = [];
  ['applications', 'projects', 'playgrounds', 'documents', 'network'].forEach(function (l) {
    finderBuild(l).forEach(function (it) {
      var hay = (it.name + ' ' + it.sub + ' ' + (it.kind || '') + ' ' + (it.role || '')).toLowerCase();
      if (hay.indexOf(q) > -1) out.push(it);
    });
  });
  return out;
}

/* ---- js/apps/finder/listing.js ---- */
/* Finder: what the window lists. */
/* ---------- Navigation ---------- */
function finderNavigate(loc, replace) {
  finderState.loc = loc;
  finderState.query = '';
  var s = document.getElementById('fd-search'); if (s) s.value = '';
  if (!replace) { finderState.history = finderState.history.slice(0, finderState.hIdx + 1); finderState.history.push(loc); finderState.hIdx++; }
  else { finderState.history = [loc]; finderState.hIdx = 0; }
  finderState.tag = null;
  finderRender();
}
function finderGo(loc) { if (!FINDER_LOCS[loc]) return; if (loc === finderState.loc && !finderState.query && !finderState.tag) return; finderNavigate(loc); }
function finderBack() { if (finderState.hIdx > 0) { finderState.hIdx--; finderState.loc = finderState.history[finderState.hIdx]; finderState.query = ''; finderState.tag = null; var s = document.getElementById('fd-search'); if (s) s.value = ''; finderRender(); } }
function finderForward() { if (finderState.hIdx < finderState.history.length - 1) { finderState.hIdx++; finderState.loc = finderState.history[finderState.hIdx]; finderState.query = ''; finderState.tag = null; finderRender(); } }
function finderView(v) { finderState.view = v; finderRender(); }
function finderSearch(q) { finderState.query = (q || '').toLowerCase().trim(); finderState.selected = -1; finderRender(); }
function finderTag(tag) { finderState.loc = 'projects'; finderState.tag = tag; finderState.query = ''; finderState.selected = -1; finderRender(); }

/* ---------- Render ---------- */
function finderRender() {
  var content = document.getElementById('fd-content');
  if (!content) return;
  var st = finderState;
  var loc = FINDER_LOCS[st.loc];
  var items;
  var title = loc.title, crumbs = loc.crumbs;
  if (st.query) { items = finderSearchAll(st.query); title = 'Search: “' + st.query + '”'; crumbs = ['This Mac', 'Search']; }
  else {
    items = finderBuild(st.loc);
    if (st.tag) { items = items.filter(function (i) { return i.kind === st.tag; }); title = 'Tag: ' + st.tag; crumbs = ['Tags', st.tag]; }
  }
  st.items = items;
  if (st.selected >= items.length) st.selected = -1;
  if (st.view === 'gallery' && st.selected < 0 && items.length) st.selected = 0;

  document.getElementById('fd-title').textContent = title;
  document.getElementById('fd-count').textContent = items.length + (items.length === 1 ? ' item' : ' items');
  document.querySelectorAll('#fd-side .fd-row[data-loc]').forEach(function (r) { r.classList.toggle('selected', !st.query && !st.tag && r.getAttribute('data-loc') === st.loc); });
  document.querySelectorAll('#fd-views button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === st.view); });
  var back = document.getElementById('fd-back'), fwd = document.getElementById('fd-fwd');
  if (back) back.disabled = st.hIdx <= 0;
  if (fwd) fwd.disabled = st.hIdx >= st.history.length - 1;
  document.getElementById('fd-path').innerHTML = crumbs.map(function (c, i) { return '<span class="crumb">' + (i === 0 ? sym('display', 12) : sym('folder', 12)) + esc(c) + '</span>'; }).join('<i>›</i>');

  if (!items.length) { content.className = 'fd-content'; content.innerHTML = '<div class="fd-empty">' + sym('search', 28) + '<div>No results</div></div>'; finderStatus(); return; }

  if (st.view === 'icons') { content.className = 'fd-content v-icons'; content.innerHTML = items.map(finderTile).join(''); }
  else if (st.view === 'list') { content.className = 'fd-content v-list'; content.innerHTML = finderList(items); }
  else { content.className = 'fd-content v-gallery'; content.innerHTML = finderGallery(items); }
  finderApplySelection();
  finderStatus();
}

function finderArt(it, cls) {
  if (it.thumb) return '<div class="' + cls + ' art-thumb' + (it.mobile ? ' mobile' : '') + '"><img src="' + it.thumb + '" alt="" loading="lazy" decoding="async" draggable="false"></div>';
  if (it.img) return '<div class="' + cls + ' art-app"><img src="' + it.img + '" alt="" loading="lazy" decoding="async" draggable="false"></div>';
  if (it.type === 'pdf') return '<div class="' + cls + ' art-pdf"><span>PDF</span></div>';
  return '<div class="' + cls + ' art-folder">' + folderIcon(it.c1, it.c2, it.kind === 'Link' ? 'text:' + it.glyph : (LAB_GLYPH[it.id] || 'link')) + '</div>';
}

function finderTile(it, i) {
  return '<div class="fd-tile" data-i="' + i + '" onclick="finderClick(event,' + i + ')" ondblclick="finderOpenItem(' + i + ')">' +
    finderArt(it, 'tile-art') + '<div class="tile-name"><span>' + esc(it.name) + '</span></div></div>';
}

function finderList(items) {
  return '<div class="fl-head"><span>Name</span><span>Kind</span><span>Category</span><span>Role</span></div>' +
    items.map(function (it, i) {
      return '<div class="fl-row" data-i="' + i + '" onclick="finderClick(event,' + i + ')" ondblclick="finderOpenItem(' + i + ')">' +
        '<span class="fl-name">' + finderArt(it, 'fl-art') + '<b>' + esc(it.name) + '</b></span><span>' + esc(it.kind || '') + '</span><span>' + esc(it.sub || '') + '</span><span>' + esc(it.role || '—') + '</span></div>';
    }).join('');
}

function finderGallery(items) {
  var sel = items[Math.max(0, finderState.selected)];
  var big = sel.thumb ? '<img src="' + sel.thumb + '" alt="" draggable="false">' : (sel.img ? '<img class="is-icon" src="' + sel.img + '" alt="" draggable="false">' : finderArt(sel, 'g-glyph'));
  var p = sel.type === 'project' ? PROJECTS.find(function (x) { return x.id === sel.id; }) : null;
  var meta = p ? '<div class="g-meta"><h3>' + esc(p.name) + '</h3><p>' + esc(p.desc) + '</p><div class="chips">' + p.tech.slice(0, 6).map(techChip).join('') + '</div></div>'
    : '<div class="g-meta"><h3>' + esc(sel.name) + '</h3><p>' + esc(sel.desc || sel.sub || '') + '</p></div>';
  return '<div class="fg-stage" ondblclick="finderOpenItem(' + finderState.selected + ')">' + big + '</div>' + meta +
    '<div class="fg-strip">' + items.map(function (it, i) { return '<div class="fg-thumb" data-i="' + i + '" onclick="finderClick(event,' + i + ')">' + finderArt(it, 'fg-art') + '</div>'; }).join('') + '</div>';
}

function finderStatus() {
  var s = document.getElementById('fd-status');
  if (!s) return;
  var n = finderState.items.length;
  s.textContent = finderState.selected > -1 ? '1 of ' + n + ' selected' : n + (n === 1 ? ' item' : ' items');
}

/* ---- js/apps/finder/selection.js ---- */
/* Finder: selecting and opening. */
function finderApplySelection() {
  var content = document.getElementById('fd-content');
  if (!content) return;
  content.querySelectorAll('[data-i]').forEach(function (n) { n.classList.toggle('selected', parseInt(n.getAttribute('data-i'), 10) === finderState.selected); });
}

function finderSelect(i) {
  var changed = finderState.selected !== i;
  finderState.selected = i;
  if (finderState.view === 'gallery' && changed) { finderRender(); var strip = document.querySelector('.fg-thumb.selected'); if (strip && strip.scrollIntoView) strip.scrollIntoView({ inline: 'center', block: 'nearest' }); return; }
  finderApplySelection();
  finderStatus();
}

function finderClick(e, i) {
  e.stopPropagation();
  finderSelect(i);
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && finderState.view !== 'gallery') finderOpenItem(i);
}
function finderBlank(e) { if (e.target.id === 'fd-content') { finderState.selected = -1; finderApplySelection(); finderStatus(); } }
function finderOpenItem(i) { var it = finderState.items[i]; if (it && it.go) it.go(); }

function finderQuickLook() {
  var it = finderState.items[finderState.selected];
  if (!it) { showToast('Select an item to Quick Look'); return; }
  if (it.type === 'project') openQuickLook(it.id); else finderOpenItem(finderState.selected);
}

function finderKey(e) {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  var st = finderState, n = st.items.length;
  if (!n) return;
  var cols = 1;
  if (st.view === 'icons') {
    var tiles = document.querySelectorAll('#fd-content .fd-tile');
    if (tiles.length > 1) { var top = tiles[0].offsetTop; cols = 0; tiles.forEach(function (t) { if (t.offsetTop === top) cols++; }); }
  }
  var cur = st.selected, next = cur;
  if (e.key === 'ArrowRight' && st.view !== 'list') next = cur < 0 ? 0 : Math.min(n - 1, cur + 1);
  else if (e.key === 'ArrowLeft' && st.view !== 'list') next = cur < 0 ? 0 : Math.max(0, cur - 1);
  else if (e.key === 'ArrowDown') next = cur < 0 ? 0 : Math.min(n - 1, cur + (st.view === 'icons' ? cols : 1));
  else if (e.key === 'ArrowUp') next = cur < 0 ? 0 : Math.max(0, cur - (st.view === 'icons' ? cols : 1));
  else if (e.key === 'Enter') { if (cur > -1) { e.preventDefault(); finderOpenItem(cur); } return; }
  else if (e.key === ' ') { e.preventDefault(); finderQuickLook(); return; }
  else return;
  e.preventDefault();
  finderSelect(next);
  var node = document.querySelector('#fd-content [data-i="' + next + '"]');
  if (node && node.scrollIntoView) node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/* ---- js/apps/finder/quick-look.js ---- */
/* Quick Look. */
/* ---------- Quick Look ---------- */
var qlState = { id: null, idx: 0 };

function openQuickLook(id) {
  var p = PROJECTS.find(function (x) { return x.id === id; });
  var host = document.getElementById('quicklook');
  if (!p || !host) return;
  qlState = { id: id, idx: 0 };
  var site = p.link ? siteKeyFor(p.link) : '';
  host.innerHTML =
    '<div class="ql-backdrop" onclick="closeQuickLook()"></div>' +
    '<div class="ql-panel' + (p.mobile ? ' is-mobile' : '') + '" role="dialog" aria-label="' + esc(p.name) + ' — Quick Look">' +
      '<div class="ql-bar"><div class="tl-group"><button class="tl tl-red" aria-label="Close" onclick="closeQuickLook()"></button><span class="tl tl-off"></span><span class="tl tl-off"></span></div>' +
        '<div class="ql-title">' + esc(p.name) + '</div><div class="ql-bar-sp"></div></div>' +
      '<div class="ql-scroll">' +
        '<div class="ql-hero" style="--c:' + p.color + '">' +
          '<button class="ql-nav prev" aria-label="Previous" onclick="qlStep(-1)">' + sym('chevL', 18) + '</button>' +
          '<div class="ql-track" id="ql-track"><div class="ql-slide story" role="img" aria-label="Animated story of ' + esc(p.name) + '">' + (window.storyArt ? storyArt(p) : '') + '</div>' + p.images.map(function (src, i) { return '<div class="ql-slide"><img src="' + src + '" alt="' + esc(p.name) + ' screenshot"' + (i ? ' loading="lazy"' : '') + ' decoding="async" draggable="false"></div>'; }).join('') + '</div>' +
          '<button class="ql-nav next" aria-label="Next" onclick="qlStep(1)">' + sym('chevR', 18) + '</button>' +
          '<div class="ql-dots" id="ql-dots">' + [0].concat(p.images).map(function (_, i) { return '<i class="' + (i === 0 ? 'on' : '') + '" onclick="qlGo(' + i + ')"></i>'; }).join('') + '</div>' +
        '</div>' +
        '<div class="ql-body">' +
          '<div class="ql-main">' +
            '<div class="ql-kicker">' + esc(p.category) + '</div><h2>' + esc(p.name) + '</h2><p class="ql-desc">' + esc(p.desc) + '</p>' +
            (p.tagline ? '<div class="ql-tag">' + esc(p.tagline) + '</div>' : '') +
            '<h4>'+ sym('person', 12) + ' Ownership</h4><ul class="ql-own">' + p.responsibilities.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
            '<h4>'+ sym('check', 12) + ' Capabilities</h4><ul class="ql-feat">' + p.features.map(function (f) { return '<li>' + sym('check', 14) + '<span><b>' + esc(f[0]) + '</b><em>' + esc(f[1]) + '</em></span></li>'; }).join('') + '</ul>' +
            '<h4>'+ sym('wrench', 12) + ' Engineering highlights</h4><ul class="ql-own ql-eng">' + p.engineering.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
            '<h4>'+ sym('apps', 12) + ' Technology stack</h4>' + Object.keys(p.stack).map(function (k) { return '<div class="ql-layer"><i>' + esc(k) + '</i><div class="chips">' + p.stack[k].map(techChip).join('') + '</div></div>'; }).join('') +
            '<h4>' + sym('search', 12) + ' Keywords</h4><div class="chips ql-kw">' + p.keywords.map(function (k) { return '<button class="chip" onclick="closeQuickLook();openSpotlight(\'' + k.replace(/'/g, '') + '\')">#' + esc(k) + '</button>'; }).join('') + '</div>' +
          '</div>' +
          '<aside class="ql-info"><dl>' +
            '<dt>' + sym('person', 11) + ' Role</dt><dd>' + esc(p.role) + '</dd><dt>' + sym('briefcase', 11) + ' Domain</dt><dd>' + esc(p.domain) + '</dd><dt>' + sym('display', 11) + ' Platform</dt><dd>' + esc(p.platform) + '</dd><dt>' + sym('folder', 11) + ' Type</dt><dd>' + esc(p.kind) + '</dd>' +
          '</dl><div class="ql-actions">' +
            (p.link ? '<a class="btn btn-primary" href="' + p.link + '" target="_blank" rel="noopener">' + esc(p.linkLabel || 'Visit') + ' ' + sym('arrowUpRight', 13) + '</a>' : '') +
            (p.altLink ? '<a class="btn" href="' + p.altLink + '" target="_blank" rel="noopener">' + esc(p.altLabel) + '</a>' : '') +
            (p.demo ? '<a class="btn" href="' + p.demo + '" target="_blank" rel="noopener">Watch demo</a>' : '') +
            (p.link && SITES[site] ? '<button class="btn" onclick="closeQuickLook();openOrFocusWindow(\'safari\',{url:\'' + site + '\'})">Preview in Safari</button>' : '') +
            '<button class="btn" onclick="closeQuickLook();openOrFocusWindow(\'mail\')">Discuss this project</button>' +
          '</div></aside>' +
        '</div>' +
      '</div>' +
    '</div>';
  host.classList.add('open');
  var track = document.getElementById('ql-track');
  if (track) track.addEventListener('scroll', function () {
    var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    qlState.idx = i;
    document.querySelectorAll('#ql-dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }, { passive: true });
}

function qlGo(i) {
  var t = document.getElementById('ql-track');
  if (t) t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' });
}
function qlStep(d) {
  var p = PROJECTS.find(function (x) { return x.id === qlState.id; });
  if (!p) return;
  var n = p.images.length + 1;
  qlGo((qlState.idx + d + n) % n);
}
function closeQuickLook() {
  var host = document.getElementById('quicklook');
  if (host) { host.classList.remove('open'); host.innerHTML = ''; }
  qlState.id = null;
}

/* ---- js/apps/finder.js ---- */
// ===== FINDER =====
// Sidebar locations, icon / list / gallery views, search, history, keyboard nav, Quick Look.
var finderState = { loc: 'projects', view: 'icons', query: '', selected: -1, items: [], history: [], hIdx: -1, sidebar: true };

var FINDER_LOCS = {
  applications: { title: 'Applications', sym: 'apps',   crumbs: ['Macintosh HD', 'Applications'] },
  projects:     { title: 'Projects',     sym: 'folder', crumbs: ['Macintosh HD', 'Users', 'jothibasu', 'Projects'] },
  playgrounds:  { title: 'Playgrounds',  sym: 'wrench', crumbs: ['Macintosh HD', 'Users', 'jothibasu', 'Playgrounds'] },
  documents:    { title: 'Documents',    sym: 'doc',    crumbs: ['Macintosh HD', 'Users', 'jothibasu', 'Documents'] },
  network:      { title: 'Network',      sym: 'globe',  crumbs: ['Network'] }
};

function getFinderContent() {
  var row = function (id) {
    var l = FINDER_LOCS[id];
    return '<button class="fd-row" data-loc="' + id + '" onclick="finderGo(\'' + id + '\')">' + sym(l.sym, 16) + '<span>' + l.title + '</span></button>';
  };
  return '<div class="fd-side" id="fd-side">' +
      '<div class="fd-side-pad win-drag"></div>' +
      '<div class="fd-group">Favorites</div>' + row('applications') + row('projects') + row('playgrounds') + row('documents') +
      '<div class="fd-group">Locations</div>' + row('network') +
      '<div class="fd-group">Tags</div>' +
      '<button class="fd-row" onclick="finderTag(\'SaaS\')"><i class="fd-dot" style="background:#0A84FF"></i><span>SaaS</span></button>' +
      '<button class="fd-row" onclick="finderTag(\'Mobile\')"><i class="fd-dot" style="background:#30D158"></i><span>Mobile</span></button>' +
      '<button class="fd-row" onclick="finderTag(\'Web\')"><i class="fd-dot" style="background:#BF5AF2"></i><span>Web</span></button>' +
    '</div>' +
    '<div class="fd-main" tabindex="0" id="fd-main" onkeydown="finderKey(event)">' +
      '<div class="fd-bar win-drag">' +
        '<div class="fd-nav" data-nodrag>' +
          '<button class="tb-btn" id="fd-back" aria-label="Back" onclick="finderBack()">' + sym('chevL') + '</button>' +
          '<button class="tb-btn" id="fd-fwd" aria-label="Forward" onclick="finderForward()">' + sym('chevR') + '</button>' +
        '</div>' +
        '<div class="fd-title"><div class="fd-title-main" id="fd-title">Projects</div><div class="fd-title-sub" id="fd-count"></div></div>' +
        '<div class="seg" data-nodrag id="fd-views">' +
          '<button data-view="icons" aria-label="Icons" onclick="finderView(\'icons\')">' + sym('grid', 15) + '</button>' +
          '<button data-view="list" aria-label="List" onclick="finderView(\'list\')">' + sym('list', 15) + '</button>' +
          '<button data-view="gallery" aria-label="Gallery" onclick="finderView(\'gallery\')">' + sym('gallery', 15) + '</button>' +
        '</div>' +
        '<button class="tb-btn" data-nodrag aria-label="Quick Look" title="Quick Look (Space)" onclick="finderQuickLook()">' + sym('star', 15) + '</button>' +
        '<label class="search-field" data-nodrag>' + sym('search', 13) + '<input id="fd-search" placeholder="Search" oninput="finderSearch(this.value)" autocomplete="off" spellcheck="false"></label>' +
      '</div>' +
      '<div class="fd-content" id="fd-content" onclick="finderBlank(event)"></div>' +
      '<div class="fd-foot"><div class="fd-path" id="fd-path"></div><div class="fd-status" id="fd-status"></div></div>' +
    '</div>';
}

function initFinder(el, opts) {
  finderState.history = []; finderState.hIdx = -1; finderState.query = ''; finderState.selected = -1;
  if (!finderState.sidebar) el.classList.add('no-side');
  finderNavigate(finderState.loc || 'projects', true);
  finderOpen(opts || {});
  var m = document.getElementById('fd-main');
  if (m) m.focus({ preventScroll: true });
}

function finderOpen(o) {
  if (!o) return;
  if (o.loc) finderGo(o.loc);
  if (o.view) finderView(o.view);
  if (o.toggle === 'sidebar') finderToggleSidebar();
  if (o.project) {
    finderGo('projects');
    var i = finderState.items.findIndex(function (x) { return x.id === o.project; });
    if (i > -1) { finderSelect(i); setTimeout(function () { openQuickLook(o.project); }, 260); }
  }
}

function finderToggleSidebar() {
  finderState.sidebar = !finderState.sidebar;
  var w = document.getElementById('win-finder');
  if (w) w.classList.toggle('no-side', !finderState.sidebar);
}

/* ---- js/apps/notes/pages.js ---- */
/* Notes: the pages. */
function yearsExperience() { return Math.max(10, new Date().getFullYear() - 2016); }

function notesAbout() {
  var cur = EXPERIENCE[0];
  return '<div class="ab-hero">' +
      '<div class="ab-photo"><img src="' + PERSON.avatar + '" alt="' + PERSON.name + '"></div>' +
      '<div class="ab-id"><div class="ab-hi">Hi, I’m</div><h1>' + PERSON.name + '</h1><div class="ab-role">' + PERSON.role + '</div>' +
        '<div class="ab-now"><i></i>' + 'CTSO' + ' at ' + cur.company + '</div></div>' +
    '</div>' +
    '<div class="ab-stats">' +
      '<div><b>' + yearsExperience() + '+</b><span>Years building</span></div>' +
      '<div><b>' + PROJECTS.length + '</b><span>Production ecosystems</span></div>' +
      '<div><b>' + LABS.length + '</b><span>Live playgrounds</span></div>' +
      '<div><b>' + TESTIMONIALS.length + '</b><span>Endorsements</span></div>' +
    '</div>' +
    '<h2>Technology &amp; security leadership</h2>' +
    '<p>' + esc(PERSON.bio) + '</p><p>' + esc(PERSON.philosophy) + '</p>' +
    '<h3>What I focus on</h3><div class="ab-focus">' + PERSON.focus.map(function (f) { return '<div><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></div>'; }).join('') + '</div>' +
    '<div class="ab-cta"><button class="btn btn-primary" onclick="openOrFocusWindow(\'finder\',{loc:\'projects\'})">' + sym('folder', 14) + ' View projects</button>' +
      '<button class="btn" onclick="openOrFocusWindow(\'mail\')">' + sym('mail', 14) + ' Say hello</button>' +
      '<button class="btn" onclick="handleAction(\'resume\')">' + sym('download', 14) + ' Download CV</button></div>' +
    '<h3>Elsewhere</h3><div class="ab-links">' +
      [['GitHub', PERSON.links.github], ['GitHub · Smart Audit', PERSON.links.githubWork], ['LinkedIn', PERSON.links.linkedin], ['Medium', PERSON.links.medium], ['X / Twitter', PERSON.links.twitter]].map(function (l) { return '<a class="pill" href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + ' ' + sym('arrowUpRight', 11) + '</a>'; }).join('') +
    '</div>';
}

function notesExperience() {
  return '<h2>Experience</h2><p class="muted">Where I’ve built, led and shipped.</p><div class="tline">' +
    EXPERIENCE.map(function (x, i) {
      return '<article class="tline-item' + (i === 0 ? ' current' : '') + '"><div class="tline-logo"><img loading="lazy" decoding="async" src="' + x.logo + '" alt="" onerror="this.style.display=\'none\'"></div>' +
        '<div class="tline-body"><div class="tline-top"><h3>' + esc(x.role) + '</h3><span class="tline-period">' + x.period + '</span></div>' +
        '<div class="tline-co">' + esc(x.company) + '</div><ul>' + x.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div></article>';
    }).join('') + '</div>';
}

function notesEducation() {
  return '<h2>Education</h2><p class="muted">Learned how to learn.</p><div class="edu">' +
    EDUCATION.map(function (e) {
      return '<div class="edu-card"><div class="edu-per">' + e.period + '</div><h3>' + esc(e.degree) + '</h3><div class="edu-sch">' + esc(e.school) + '</div><span class="pill ok">' + esc(e.note) + '</span></div>';
    }).join('') + '</div>';
}

function notesSkills() {
  var grid = function (list) { return '<div class="sk-grid">' + list.map(function (s) { return '<div class="sk"><img src="' + skillIcon(s[1]) + '" alt="" loading="lazy"><span>' + s[0] + '</span></div>'; }).join('') + '</div>'; };
  return '<h2>Skills &amp; Tools</h2><p class="muted">Worked around these technologies, designed around these tools.</p>' +
    '<h3>Top skills</h3><div class="ab-links">' + PERSON.topSkills.map(function (t) { return '<span class="pill">' + esc(t) + '</span>'; }).join('') + '</div>' +
    '<h3>Development</h3>' + grid(SKILLS.development) + '<h3>Design</h3>' + grid(SKILLS.design) +
    '<h3>Languages &amp; certification</h3><div class="ab-links">' + PERSON.languages.map(function (l) { return '<span class="pill">' + l[0] + ' · ' + l[1] + '</span>'; }).join('') + PERSON.certifications.map(function (c) { return '<span class="pill ok">' + esc(c) + '</span>'; }).join('') + '</div>';
}

function notesContact() {
  var row = function (icon, label, value, action) { return '<button class="ct-row" onclick="' + action + '"><span class="ct-ico">' + sym(icon, 16) + '</span><span class="ct-txt"><i>' + label + '</i><b>' + esc(value) + '</b></span>' + sym('chevR', 14) + '</button>'; };
  return '<h2>Let’s talk</h2><p class="muted">Always open to discussing new products, leadership roles or interesting problems.</p><div class="ct-list">' +
    row('map', 'Location', PERSON.location, "void 0") +
    row('mail', 'Email', PERSON.email, "openOrFocusWindow('mail')") +
    row('link', 'LinkedIn', 'linkedin.com/in/jothibasuofficial', "window.open(PERSON.links.linkedin,'_blank')") +
    row('briefcase', 'GitHub', 'github.com/jothibasuofficial', "window.open(PERSON.links.github,'_blank')") +
    row('briefcase', 'GitHub · Smart Audit', 'github.com/jothibasu-smartaudit', "window.open(PERSON.links.githubWork,'_blank')") +
    row('download', 'Resume', 'Jothibasu_New.pdf', "handleAction('resume')") +
    '</div>';
}

/* ---- js/apps/notes.js ---- */
// ===== NOTES (About me, experience, education, skills, contact) =====
var notesState = { note: 'about' };

var NOTE_LIST = [
  { id: 'about',      title: 'About Me',        snip: 'Co-Founder & CTSO',  sym: 'person' },
  { id: 'experience', title: 'Experience',      snip: 'Smart Audit · Strakin · Search Anything', sym: 'briefcase' },
  { id: 'education',  title: 'Education',       snip: 'Chennai Institute of Technology', sym: 'cap' },
  { id: 'skills',     title: 'Skills & Tools',  snip: 'Development, cloud and design', sym: 'wrench' },
  { id: 'contact',    title: 'Contact',         snip: PERSON.email, sym: 'mail' }
];

function getNotesContent() {
  return '<div class="nt-side">' +
      '<div class="nt-side-top win-drag"><span class="nt-folder">' + sym('folder', 14) + ' Jothibasu</span></div>' +
      '<div class="nt-pin">Pinned</div>' +
      '<div class="nt-list" id="nt-list">' + NOTE_LIST.map(function (n) {
        return '<button class="nt-item" data-note="' + n.id + '" onclick="notesGo(\'' + n.id + '\')"><span class="nt-ico">' + sym(n.sym, 15) + '</span><span class="nt-txt"><b>' + n.title + '</b><i>' + esc(n.snip) + '</i></span></button>';
      }).join('') + '</div>' +
    '</div>' +
    '<div class="nt-main">' +
      '<div class="nt-bar win-drag"><div class="nt-bar-title" id="nt-bar-title">About Me</div>' +
        '<div class="nt-bar-actions" data-nodrag>' +
          '<button class="tb-btn" aria-label="Copy email" title="Copy email" onclick="copyText(PERSON.email,\'Email copied\')">' + sym('mail', 15) + '</button>' +
          '<button class="tb-btn" aria-label="Download resume" title="Download resume" onclick="handleAction(\'resume\')">' + sym('download', 15) + '</button>' +
          '<button class="tb-btn" aria-label="Switch to classic view" title="Switch to classic view" onclick="handleAction(\'main-portfolio\')">' + sym('share', 15) + '</button>' +
        '</div></div>' +
      '<div class="nt-page" id="nt-page"></div>' +
    '</div>';
}

function initNotes(el, opts) { notesGo((opts && opts.note) || notesState.note || 'about', true); }
function notesOpen(o) { if (o && o.note) notesGo(o.note); }

function notesGo(id, instant) {
  if (!NOTE_LIST.some(function (n) { return n.id === id; })) id = 'about';
  notesState.note = id;
  document.querySelectorAll('#nt-list .nt-item').forEach(function (b) { b.classList.toggle('selected', b.getAttribute('data-note') === id); });
  var t = document.getElementById('nt-bar-title');
  var meta = NOTE_LIST.find(function (n) { return n.id === id; });
  if (t) t.textContent = meta.title;
  var page = document.getElementById('nt-page');
  if (!page) return;
  var html = id === 'experience' ? notesExperience() : id === 'education' ? notesEducation() : id === 'skills' ? notesSkills() : id === 'contact' ? notesContact() : notesAbout();
  page.innerHTML = '<div class="nt-doc ' + (instant ? '' : 'fade-in') + '">' + html + '</div>';
  page.scrollTop = 0;
}

/* ---- js/apps/messages/bubbles.js ---- */
/* Messages: bubbles and the typing dots. */
function msgBubble(dir, text, chip, instant) {
  var thread = document.getElementById('ms-thread');
  if (!thread) return null;
  var b = document.createElement('div');
  b.className = 'bubble ' + dir + (instant ? '' : ' pop');
  b.innerHTML = esc(text).replace(/\n/g, '<br>');
  thread.appendChild(b);
  if (chip) {
    var a = document.createElement('div');
    a.className = 'bubble-actions ' + dir;
    a.innerHTML = chip.map(function (c) { return '<button class="pill act" onclick="' + c.run + '">' + esc(c.label) + '</button>'; }).join('');
    thread.appendChild(a);
  }
  thread.scrollTop = thread.scrollHeight;
  return b;
}

function msgTyping(on) {
  var thread = document.getElementById('ms-thread');
  if (!thread) return;
  var t = document.getElementById('ms-typing');
  if (on && !t) {
    t = document.createElement('div');
    t.id = 'ms-typing'; t.className = 'bubble in typing';
    t.innerHTML = '<i></i><i></i><i></i>';
    thread.appendChild(t);
    thread.scrollTop = thread.scrollHeight;
  } else if (!on && t) t.remove();
}

function msgPushMe(dir, text, instant, chip) {
  msgState.me.push({ dir: dir, text: text, chip: chip });
  if (msgState.cur === 'me') msgBubble(dir, text, chip, instant);
  msgRenderList();
}

/* ---- js/apps/messages/conversation.js ---- */
/* Messages: one conversation. */
function msgSelect(id) {
  var c = msgConvos().find(function (x) { return x.id === id; });
  if (!c) c = msgConvos()[0];
  msgState.cur = c.id;
  msgState.token = (msgState.token || 0) + 1; // cancels in-flight animations of the previous thread
  msgRenderList();
  var head = document.getElementById('ms-head');
  if (head) head.innerHTML = msgAvatar(c, 'm-av lg') + '<div class="ms-head-name">' + esc(c.name) + '<small>' + esc(c.me ? 'Auto-reply · replies come from my portfolio data' : c.sub) + '</small></div>';
  var thread = document.getElementById('ms-thread');
  var input = document.getElementById('ms-input'), send = document.getElementById('ms-send');
  var chips = document.getElementById('ms-chips');
  if (!thread) return;
  thread.innerHTML = '';
  if (c.me) {
    input.disabled = false; send.disabled = false; input.placeholder = 'iMessage';
    chips.style.display = '';
    msgChips();
    if (!msgState.me.length) {
      msgState.me = [];
      msgPushMe('in', 'Hey! 👋 I’m Jothibasu — ' + PERSON.role + '.', true);
      msgPushMe('in', 'Ask me about my projects, stack or experience — or tap a suggestion below.', true);
    } else {
      msgState.me.forEach(function (m) { msgBubble(m.dir, m.text, m.chip, true); });
    }
  } else {
    input.disabled = true; send.disabled = true; input.value = ''; input.placeholder = 'Endorsement · read-only';
    chips.style.display = 'none';
    msgEndorsement(c);
  }
  thread.scrollTop = thread.scrollHeight;
}

function msgEndorsement(c) {
  var t = c.t, token = msgState.token;
  var sentences = t.text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [t.text];
  var chunks = [], cur = '';
  sentences.forEach(function (s) { if ((cur + s).length > 150 && cur) { chunks.push(cur.trim()); cur = s; } else cur += s; });
  if (cur.trim()) chunks.push(cur.trim());
  var thread = document.getElementById('ms-thread');
  var day = document.createElement('div');
  day.className = 'ms-day';
  day.innerHTML = '<b>Recommendation</b> · ' + esc(t.role) + ', ' + esc(t.org);
  thread.appendChild(day);
  var done = function () {
    if (token !== msgState.token) return;
    var cap = document.createElement('div');
    cap.className = 'ms-attrib';
    cap.innerHTML = 'Read · Endorsed by <b>' + esc(t.name) + '</b>';
    thread.appendChild(cap);
    thread.scrollTop = thread.scrollHeight;
  };
  if (msgState.seen[c.id]) { chunks.forEach(function (x) { msgBubble('in', x, null, true); }); done(); return; }
  msgState.seen[c.id] = true;
  var i = 0;
  var step = function () {
    if (token !== msgState.token) return;
    if (i >= chunks.length) { msgTyping(false); done(); return; }
    msgTyping(true);
    setTimeout(function () {
      if (token !== msgState.token) return;
      msgTyping(false);
      msgBubble('in', chunks[i++], null, false);
      setTimeout(step, 260);
    }, Math.min(1100, 380 + chunks[i].length * 7));
  };
  step();
}

/* ---- js/apps/messages/answers.js ---- */
/* Messages: suggested questions and their answers. */
/* ---------- Auto-reply (chat with "me") ---------- */
var MSG_SUGGEST = ['What do you build?', 'Show me your projects', 'What’s your tech stack?', 'Are you available?'];

function msgChips() {
  var chips = document.getElementById('ms-chips');
  if (!chips) return;
  chips.innerHTML = MSG_SUGGEST.map(function (s) { return '<button class="pill" onclick="msgAsk(this.textContent)">' + esc(s) + '</button>'; }).join('');
}

function msgAsk(text) { var i = document.getElementById('ms-input'); if (i && !i.disabled) { i.value = text; msgSend(); } }

function msgSend(e) {
  if (e) e.preventDefault();
  var input = document.getElementById('ms-input');
  if (!input || input.disabled || msgState.busy) return;
  var text = input.value.trim();
  if (!text) return;
  input.value = '';
  msgPushMe('out', text, false);
  var reply = msgAnswer(text);
  msgState.busy = true;
  var token = msgState.token;
  msgTyping(true);
  setTimeout(function () {
    msgTyping(false);
    msgState.busy = false;
    if (token !== msgState.token && msgState.cur !== 'me') { msgState.me.push({ dir: 'in', text: reply.text, chip: reply.chip }); msgRenderList(); return; }
    msgPushMe('in', reply.text, false, reply.chip);
  }, 650 + Math.min(900, reply.text.length * 6));
}

function msgAnswer(q) {
  var s = q.toLowerCase();
  var has = function (re) { return re.test(s); };
  var cur = EXPERIENCE[0];
  if (has(/\b(hi|hello|hey|hola|yo|sup)\b/)) return { text: 'Hey there! 👋 Great to meet you. Want a quick tour of my work, my stack, or how to reach me?' };
  if (has(/project|build|built|ship|product|portfolio|work on|case stud/)) return {
    text: 'I’ve shipped ' + PROJECTS.length + ' production ecosystems — ' + PROJECTS.slice(0, 4).map(function (p) { return p.name; }).join(', ') + ' and more — across audit, compliance, fintech, healthcare and event-tech. I’ve also built ' + LABS.length + ' interactive playgrounds.',
    chip: [{ label: 'Open Projects', run: "openOrFocusWindow('finder',{loc:'projects'})" }, { label: 'Open Playgrounds', run: "openOrFocusWindow('finder',{loc:'playgrounds'})" }] };
  if (has(/stack|tech|skill|language|framework|tool|cloud|react|node|angular|mongo|docker/)) return {
    text: 'Day to day: React / React Native / Angular on the front, Node.js + MongoDB / MySQL / Redis behind it, deployed on Docker & Kubernetes across GCP, AWS and DigitalOcean. I also design in Sketch and Adobe XD.',
    chip: [{ label: 'See all tools', run: "openOrFocusWindow('notes',{note:'skills'})" }] };
  if (has(/experience|career|job|role|cto|work history|background|company|smart audit|strakin/)) return {
    text: 'I’m currently Co-Founder & ' + cur.role + ' at ' + cur.company + ' (' + cur.period + '). At Smart Audit I was CTO for five years and started as a Full Stack Engineer. Before that: Founding Engineer at Strakin and Founder & CEO of Search Anything.',
    chip: [{ label: 'View experience', run: "openOrFocusWindow('notes',{note:'experience'})" }] };
  if (has(/educat|degree|college|study|university|school/)) return { text: 'I hold a B.E. in Computer Science Engineering from Chennai Institute of Technology (2014–2018, 8/10 CGPA).', chip: [{ label: 'Education', run: "openOrFocusWindow('notes',{note:'education'})" }] };
  if (has(/resume|cv\b|curriculum/)) return { text: 'Here you go — my latest resume as a PDF.', chip: [{ label: 'Download Resume', run: "handleAction('resume')" }] };
  if (has(/hire|available|availability|contact|email|reach|talk|connect|collab|freelance|opportunit/)) return {
    text: 'I’m open to interesting conversations. Email is the fastest way to reach me — ' + PERSON.email + '. I’ll open a draft for you.',
    chip: [{ label: 'Write an email', run: "openOrFocusWindow('mail')" }, { label: 'LinkedIn', run: "window.open(PERSON.links.linkedin,'_blank')" }] };
  if (has(/write|blog|article|medium|read/)) return { text: 'I write about engineering careers, algorithms and how things work. Have a look at my library.', chip: [{ label: 'Open Books', run: "openOrFocusWindow('books')" }] };
  if (has(/who|about|yourself|introduce/)) return { text: PERSON.bio, chip: [{ label: 'About me', run: "openOrFocusWindow('notes',{note:'about'})" }] };
  if (has(/thank|thanks|cool|great|nice|awesome|wow/)) return { text: 'Thank you! 🙌 If you’d like to chat properly, drop me an email.', chip: [{ label: 'Write an email', run: "openOrFocusWindow('mail')" }] };
  return { text: 'I’m a simple auto-responder, so I might have missed that. Try asking about my projects, tech stack, experience or resume — or email me directly and I’ll reply myself.', chip: [{ label: 'Write an email', run: "openOrFocusWindow('mail')" }] };
}

/* ---- js/apps/messages.js ---- */
// ===== MESSAGES =====
// Conversation 0 is a rule-based auto-reply chat that answers only from the portfolio data.
// The rest are the endorsements, rendered as incoming iMessage threads.
var msgState = { cur: 'me', seen: {}, me: [], busy: false, filter: '' };

function msgInitials(n) { return n.split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase(); }

function msgConvos() {
  var list = [{ id: 'me', name: PERSON.name, sub: 'Auto-reply · Ask me anything', avatar: PERSON.avatar, me: true }];
  TESTIMONIALS.forEach(function (t, i) { list.push({ id: 't' + i, name: t.name, sub: t.role + ', ' + t.org, avatar: t.logo, preview: t.text, t: t, idx: i }); });
  return list;
}

function msgAvatar(c, cls) {
  return '<span class="' + (cls || 'm-av') + (c.me ? ' me' : '') + '">' + (c.avatar ? '<img src="' + c.avatar + '" alt="" onerror="this.remove()">' : '') + '<i>' + msgInitials(c.name) + '</i></span>';
}

function getMessagesContent() {
  return '<div class="ms-side">' +
      '<div class="ms-side-top win-drag"><label class="search-field" data-nodrag>' + sym('search', 13) + '<input placeholder="Search" oninput="msgFilter(this.value)" autocomplete="off" spellcheck="false"></label></div>' +
      '<div class="ms-list" id="ms-list"></div>' +
    '</div>' +
    '<div class="ms-main">' +
      '<div class="ms-head win-drag" id="ms-head"></div>' +
      '<div class="ms-thread" id="ms-thread"></div>' +
      '<div class="ms-chips" id="ms-chips"></div>' +
      '<form class="ms-compose" id="ms-compose" onsubmit="msgSend(event)">' +
        '<input id="ms-input" placeholder="iMessage" autocomplete="off" spellcheck="false">' +
        '<button type="submit" class="ms-send" id="ms-send" aria-label="Send">' + sym('send', 14) + '</button>' +
      '</form>' +
    '</div>';
}

function initMessages(el, opts) {
  msgRenderList();
  var o = opts || {};
  var id = typeof o.chat === 'number' ? 't' + o.chat : (o.chat || msgState.cur || 'me');
  msgSelect(id);
}
function messagesOpen(o) { if (o && o.chat !== undefined) msgSelect(typeof o.chat === 'number' ? 't' + o.chat : o.chat); }

function msgFilter(q) { msgState.filter = (q || '').toLowerCase(); msgRenderList(); }

function msgRenderList() {
  var list = document.getElementById('ms-list');
  if (!list) return;
  var q = msgState.filter;
  list.innerHTML = msgConvos().filter(function (c) { return !q || (c.name + ' ' + c.sub).toLowerCase().indexOf(q) > -1; }).map(function (c) {
    var prev = c.me ? (msgState.me.length ? msgState.me[msgState.me.length - 1].text : c.sub) : c.preview;
    return '<button class="ms-row' + (c.id === msgState.cur ? ' selected' : '') + '" data-id="' + c.id + '" onclick="msgSelect(\'' + c.id + '\')">' + msgAvatar(c) +
      '<span class="ms-row-txt"><span class="ms-row-top"><b>' + esc(c.name) + '</b>' + (c.me ? '<em>Pinned</em>' : '<em>' + esc(c.t.org) + '</em>') + '</span><span class="ms-row-prev">' + esc(prev) + '</span></span></button>';
  }).join('');
}

/* ---- js/apps/safari/tabs.js ---- */
/* Safari: tabs and addresses. */
function safariCur() { return sf.tabs.find(function (t) { return t.id === sf.cur; }); }

function safariNewTab(url, silent) {
  if (sf.tabs.length >= 8) { showToast('Close a tab to open another'); return; }
  var t = { id: sf.next++, hist: [url || ''], hi: 0, title: 'Start Page' };
  sf.tabs.push(t);
  sf.cur = t.id;
  safariRender();
  if (!silent) { var i = document.getElementById('sf-input'); if (i) i.focus(); }
}

function safariCloseTab(id, e) {
  if (e) e.stopPropagation();
  var i = sf.tabs.findIndex(function (t) { return t.id === id; });
  if (i < 0) return;
  if (sf.tabs.length === 1) { closeWindow('safari'); return; }
  sf.tabs.splice(i, 1);
  if (sf.cur === id) sf.cur = sf.tabs[Math.max(0, i - 1)].id;
  safariRender();
}

function safariSelectTab(id) { sf.cur = id; safariRender(); }

/* ---------- URL resolution ---------- */
function safariResolve(raw) {
  var s = (raw || '').trim();
  if (!s) return { kind: 'start' };
  var key = siteKeyFor(s);
  var lower = key.toLowerCase();
  var hit = Object.keys(SITES).find(function (k) { return k.toLowerCase() === lower; });
  if (hit) {
    var site = SITES[hit];
    return site.src ? { kind: 'frame', key: hit, src: site.src, title: site.title } : { kind: 'external', key: hit, site: site };
  }
  var own = /^jothibasuofficial\.github\.io(\/.*)?$/i.exec(key);
  if (own) {
    var path = (own[1] || '').replace(/^\//, '');
    return { kind: 'frame', key: key, src: ROOT + path, title: key };
  }
  var looksLikeUrl = /^(https?:\/\/)/i.test(s) || /^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(s);
  if (looksLikeUrl) {
    var full = /^https?:\/\//i.test(s) ? s : 'https://' + s;
    return { kind: 'external', key: key, site: { title: key.split('/')[0], ext: full, desc: 'This site can’t be displayed inside the portfolio window.' } };
  }
  return { kind: 'search', key: s, q: s };
}

function safariSubmit(e) {
  e.preventDefault();
  var i = document.getElementById('sf-input');
  safariGo(i ? i.value : '');
  if (i) i.blur();
}

function safariGo(raw) {
  var t = safariCur();
  if (!t) return;
  t.hist = t.hist.slice(0, t.hi + 1);
  t.hist.push(raw || '');
  t.hi = t.hist.length - 1;
  safariRender();
}
function safariBack() { var t = safariCur(); if (t && t.hi > 0) { t.hi--; safariRender(); } }
function safariForward() { var t = safariCur(); if (t && t.hi < t.hist.length - 1) { t.hi++; safariRender(); } }
function safariReload() { var t = safariCur(); if (t) safariRender(true); }

function safariShare() {
  var t = safariCur(); if (!t) return;
  var r = safariResolve(t.hist[t.hi]);
  var link = r.kind === 'external' ? r.site.ext : r.kind === 'frame' ? 'https://' + r.key : window.location.href;
  copyText(link, 'Link copied');
}

/* ---- js/apps/safari/pages.js ---- */
/* Safari: the page area. */
/* ---------- Rendering ---------- */
function safariRender(forceReload) {
  var view = document.getElementById('sf-view');
  if (!view) return;
  var t = safariCur();
  var r = safariResolve(t.hist[t.hi]);
  t.title = r.kind === 'start' ? 'Start Page' : r.kind === 'frame' ? r.title : r.kind === 'external' ? r.site.title : 'Search';

  // tab strip
  var tabs = document.getElementById('sf-tabs');
  tabs.classList.toggle('single', sf.tabs.length === 1);
  tabs.innerHTML = sf.tabs.map(function (x) {
    return '<div class="sf-tab' + (x.id === sf.cur ? ' on' : '') + '" onclick="safariSelectTab(' + x.id + ')"><span class="sf-tab-t">' + esc(x.title) + '</span><button aria-label="Close tab" onclick="safariCloseTab(' + x.id + ',event)">' + sym('xmark', 9) + '</button></div>';
  }).join('');

  // address bar
  var input = document.getElementById('sf-input');
  var shown = r.kind === 'start' ? '' : r.kind === 'search' ? r.q : r.key;
  if (input && document.activeElement !== input) input.value = shown;
  var lock = document.getElementById('sf-lock');
  if (lock) lock.innerHTML = r.kind === 'start' || r.kind === 'search' ? sym('search', 12) : sym('lock', 11);
  document.getElementById('sf-back').disabled = t.hi <= 0;
  document.getElementById('sf-fwd').disabled = t.hi >= t.hist.length - 1;
  document.getElementById('sf-reload').style.display = r.kind === 'frame' ? '' : 'none';
  var win = document.getElementById('win-safari');
  if (win) win.setAttribute('aria-label', 'Safari — ' + t.title);

  // page
  var page = view.querySelector('.sf-page');
  if (!page) { page = document.createElement('div'); page.className = 'sf-page'; view.appendChild(page); }
  var key = t.id + '|' + t.hist[t.hi] + '|' + t.hi;
  if (page.getAttribute('data-key') === key && !forceReload) return;
  page.setAttribute('data-key', key);
  page.className = 'sf-page k-' + r.kind;
  if (r.kind === 'start') page.innerHTML = safariStart();
  else if (r.kind === 'frame') {
    page.innerHTML = '<iframe class="sf-frame" title="' + esc(r.title) + '" src="' + r.src + '" onload="safariLoaded(this)"></iframe><div class="sf-loading" id="sf-loading"><i></i></div>';
    safariProgress(true);
  } else if (r.kind === 'external') page.innerHTML = safariExternal(r);
  else page.innerHTML = safariSearch(r);
  page.scrollTop = 0;
}

function safariProgress(on) {
  var p = document.getElementById('sf-progress');
  if (!p) return;
  p.classList.remove('run', 'done');
  void p.offsetWidth;
  p.classList.add(on ? 'run' : 'done');
}

function safariLoaded(frame) {
  var l = document.getElementById('sf-loading');
  if (l) l.remove();
  safariProgress(false);
  try {
    var d = frame.contentDocument;
    var t = safariCur();
    if (d && d.title && t) {
      t.title = d.title.replace(/\s*\|.*$/, '') || t.title;
      var tabEl = document.querySelector('#sf-tabs .sf-tab.on .sf-tab-t');
      if (tabEl) tabEl.textContent = t.title;
    }
  } catch (e) { /* cross-origin or file:// — keep the known title */ }
}

/* ---- js/apps/safari/start-page.js ---- */
/* Safari: start page, search and pages that open outside. */
function safariStart() {
  var fav = [
    { n: 'Smart Audit', k: 'smartaudit.co', img: '2019/img/experience/smart-audit-new.png' },
    { n: 'Compliance Box', k: 'compliancebox.co', img: 'assets/images/brands/compliance-box.png' },
    { n: 'Glukoin', k: 'glukoin.com', img: 'assets/images/brands/glukoin.png' },
    { n: 'Strakin', k: 'strakin.com', img: '2019/img/experience/strakin.png' },
    { n: 'Portfolio', k: 'jothibasuofficial.github.io', c: '#30B94D', t: '🏠' },
    { n: 'Playgrounds', k: 'jothibasuofficial.github.io/experiments', c: '#FF9F0A', t: '🧪' },
    { n: 'GitHub', k: 'github.com/jothibasuofficial', img: 'assets/images/brands/github.svg' },
    { n: 'GitHub (SA)', k: 'github.com/jothibasu-smartaudit', img: 'assets/images/brands/github.svg' },
    { n: 'LinkedIn', k: 'linkedin.com/in/jothibasuofficial', img: 'assets/images/brands/linkedin.svg' },
    { n: 'Medium', k: 'medium.com/@jothibasuofficial', img: 'assets/images/brands/medium.svg' }
  ];
  return '<div class="sf-start"><h1>Start Page</h1>' +
    '<h2>Favorites</h2><div class="sf-fav">' + fav.map(function (f) {
      return '<button onclick="safariGo(\'' + f.k + '\')">' + (f.img ? '<span class="logo"><img src="' + ROOT + f.img + '" alt="" loading="lazy"></span>' : '<span style="background:' + f.c + '">' + f.t + '</span>') + '<i>' + f.n + '</i></button>';
    }).join('') + '</div>' +
    '<h2>Reading List</h2><div class="sf-read">' + ARTICLES.map(function (a) {
      return '<a href="' + a.url + '" target="_blank" rel="noopener"><span class="sf-read-img"><img src="' + a.cover + '" alt="" loading="lazy"></span><b>' + esc(a.title) + '</b><i>' + esc(a.source) + '</i></a>';
    }).join('') + '</div>' +
    '<h2>Playgrounds</h2><div class="sf-labs">' + LABS.map(function (l) {
      return '<button onclick="safariGo(\'jothibasuofficial.github.io/' + l.path.replace(/\/$/, '') + '\')"><span class="sf-folder">' + labFolder(l) + '</span><div><b>' + esc(l.name) + '</b><i>' + esc(l.topic) + '</i></div></button>';
    }).join('') + '</div></div>';
}

function safariExternal(r) {
  var s = r.site;
  return '<div class="sf-ext">' +
    (s.img ? '<div class="sf-ext-shot"><div class="shot-bar"><i></i><i></i><i></i></div><img loading="lazy" decoding="async" src="' + s.img + '" alt="' + esc(s.title) + ' preview"></div>' : '<div class="sf-ext-ico">' + sym('globe', 44) + '</div>') +
    '<h2>' + esc(s.title) + '</h2><div class="sf-ext-url">' + esc(r.key) + '</div><p>' + esc(s.desc || '') + '</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + s.ext + '" target="_blank" rel="noopener">Open in New Tab ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="safariBack()">Go Back</button></div>' +
    '<small>This website doesn’t allow being embedded, so it opens in your browser instead.</small></div>';
}

function safariSearch(r) {
  var url = 'https://duckduckgo.com/?q=' + encodeURIComponent(r.q);
  return '<div class="sf-ext"><div class="sf-ext-ico">' + sym('search', 44) + '</div><h2>Search for “' + esc(r.q) + '”</h2><p>Search the web, or look it up in the portfolio with Spotlight.</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + url + '" target="_blank" rel="noopener">Search the Web ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="openSpotlight();document.getElementById(\'spotlight-input\').value=\'' + esc(r.q).replace(/'/g, '') + '\';spotlightSearch(\'' + esc(r.q).replace(/'/g, '') + '\')">Search Portfolio</button></div></div>';
}

/* ---- js/apps/safari.js ---- */
// ===== SAFARI =====
// Tabs, per-tab history, Start Page. Same-origin pages (main portfolio, playgrounds) render in an iframe.
// External sites usually forbid framing, so they get a native preview page with "Open in New Tab".
var sf = { tabs: [], cur: null, next: 1 };

function getSafariContent() {
  return '<div class="sf-top">' +
      '<div class="sf-bar win-drag">' +
        '<div class="sf-nav" data-nodrag>' +
          '<button class="tb-btn" id="sf-back" aria-label="Back" onclick="safariBack()">' + sym('chevL') + '</button>' +
          '<button class="tb-btn" id="sf-fwd" aria-label="Forward" onclick="safariForward()">' + sym('chevR') + '</button>' +
        '</div>' +
        '<form class="sf-url" data-nodrag onsubmit="safariSubmit(event)">' +
          '<span class="sf-lock" id="sf-lock">' + sym('search', 12) + '</span>' +
          '<input id="sf-input" placeholder="Search or enter website name" autocomplete="off" autocapitalize="off" spellcheck="false" onfocus="this.select()">' +
          '<button type="button" class="sf-reload" id="sf-reload" aria-label="Reload" onclick="safariReload()">' + sym('reload', 13) + '</button>' +
        '</form>' +
        '<div class="sf-acts" data-nodrag>' +
          '<button class="tb-btn" aria-label="Share" title="Copy link" onclick="safariShare()">' + sym('share', 15) + '</button>' +
          '<button class="tb-btn" aria-label="New Tab" title="New Tab" onclick="safariNewTab()">' + sym('plus', 15) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="sf-tabs" id="sf-tabs"></div>' +
      '<div class="sf-progress" id="sf-progress"></div>' +
    '</div>' +
    '<div class="sf-view" id="sf-view"></div>';
}

function initSafari(el, opts) {
  sf = { tabs: [], cur: null, next: 1 };
  safariNewTab('', true);
  safariOpen(opts || {});
}

function safariOpen(o) {
  if (!o) return;
  if (o.newTab && !o.url) { safariNewTab(); return; }
  if (o.url) {
    var cur = safariCur();
    if (cur && !cur.hist[cur.hi]) safariGo(o.url);        // reuse an empty start-page tab
    else { safariNewTab('', true); safariGo(o.url); }
  }
}

/* ---- js/apps/books.js ---- */
// ===== BOOKS (Writing) =====
var booksState = { view: 'home', article: null };
var BOOK_TINTS = ['#FF9500', '#5E5CE6', '#30B94D', '#FF375F', '#0A84FF'];

function getBooksContent() {
  var row = function (id, label, s, count) { return '<button class="bk-row" data-view="' + id + '" onclick="booksGo(\'' + id + '\')">' + sym(s, 16) + '<span>' + label + '</span>' + (count ? '<em>' + count + '</em>' : '') + '</button>'; };
  return '<div class="bk-side">' +
      '<div class="bk-side-top win-drag"></div>' +
      row('home', 'Reading Now', 'book') + row('writing', 'Writing', 'compose', ARTICLES.length) + row('archive', 'Archive', 'clock', ARCHIVE.length) +
      '<div class="bk-group">Elsewhere</div>' +
      '<a class="bk-row" href="' + PERSON.links.medium + '" target="_blank" rel="noopener">' + sym('globe', 16) + '<span>Medium</span></a>' +
      '<a class="bk-row" href="' + PERSON.links.linkedin + '" target="_blank" rel="noopener">' + sym('link', 16) + '<span>LinkedIn</span></a>' +
    '</div>' +
    '<div class="bk-main"><div class="bk-bar win-drag"><button class="tb-btn" id="bk-back" data-nodrag aria-label="Back" onclick="booksGo(\'writing\')" style="visibility:hidden">' + sym('chevL') + '</button><div class="bk-bar-title" id="bk-title">Reading Now</div><div class="bk-bar-sp"></div></div>' +
    '<div class="bk-page" id="bk-page"></div></div>';
}

function initBooks(el, opts) { booksGo('home'); booksOpen(opts || {}); }
function booksOpen(o) { if (o && o.article) booksDetail(o.article); }

function booksGo(view) {
  booksState.view = view;
  document.querySelectorAll('.bk-side .bk-row[data-view]').forEach(function (r) { r.classList.toggle('selected', r.getAttribute('data-view') === view); });
  var page = document.getElementById('bk-page'), title = document.getElementById('bk-title'), back = document.getElementById('bk-back');
  if (!page) return;
  if (back) back.style.visibility = 'hidden';
  if (view === 'home') {
    title.textContent = 'Reading Now';
    var a = ARTICLES[0];
    page.innerHTML = '<div class="fade-in">' +
      '<section class="bk-hero" style="--t:' + BOOK_TINTS[0] + '"><div class="bk-hero-cover" onclick="booksDetail(\'' + a.id + '\')">' + booksCover(a, 0) + '</div>' +
        '<div class="bk-hero-txt"><div class="kicker">Featured · ' + esc(a.topic) + '</div><h2>' + esc(a.title) + '</h2><p>' + esc(a.desc) + '</p>' +
        '<div class="row"><a class="btn btn-primary" href="' + a.url + '" target="_blank" rel="noopener">Read now ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="booksDetail(\'' + a.id + '\')">Details</button></div></div></section>' +
      '<h3 class="bk-h">Latest writing</h3><div class="bk-shelf">' + ARTICLES.map(booksBook).join('') + '</div>' +
      '<h3 class="bk-h">From the archive</h3><div class="bk-archive">' + ARCHIVE.map(booksArchiveRow).join('') + '</div></div>';
  } else if (view === 'writing') {
    title.textContent = 'Writing';
    page.innerHTML = '<div class="bk-shelf grid fade-in">' + ARTICLES.map(booksBook).join('') + '</div>';
  } else if (view === 'archive') {
    title.textContent = 'Archive';
    page.innerHTML = '<div class="bk-archive fade-in">' + ARCHIVE.map(booksArchiveRow).join('') + '</div>';
  }
  page.scrollTop = 0;
}

function booksCover(a, i) {
  var tint = BOOK_TINTS[i % BOOK_TINTS.length];
  return '<div class="book" style="--t:' + tint + '"><div class="book-art">' + (a.cover ? '<img src="' + a.cover + '" alt="" loading="lazy" draggable="false" onerror="this.remove()">' : '') + '</div><div class="book-spine"></div><div class="book-shade"></div><div class="book-label"><span>' + esc(a.topic) + '</span></div></div>';
}

function booksBook(a, i) {
  return '<button class="bk-book" onclick="booksDetail(\'' + a.id + '\')">' + booksCover(a, i) + '<b>' + esc(a.title) + '</b><i>' + esc(a.source) + '</i></button>';
}

function booksArchiveRow(a) {
  return '<a class="bk-arow" href="' + a.url + '" target="_blank" rel="noopener"><span class="bk-athumb">' + (a.cover ? '<img src="' + a.cover + '" alt="" loading="lazy" onerror="this.remove()">' : sym('doc', 18)) + '</span><b>' + esc(a.title) + '</b>' + sym('arrowUpRight', 14) + '</a>';
}

function booksDetail(id) {
  var i = ARTICLES.findIndex(function (x) { return x.id === id; });
  if (i < 0) return;
  var a = ARTICLES[i];
  var page = document.getElementById('bk-page'), title = document.getElementById('bk-title'), back = document.getElementById('bk-back');
  if (!page) return;
  title.textContent = a.topic;
  if (back) back.style.visibility = 'visible';
  document.querySelectorAll('.bk-side .bk-row[data-view]').forEach(function (r) { r.classList.toggle('selected', r.getAttribute('data-view') === 'writing'); });
  page.innerHTML = '<div class="bk-detail fade-in"><div class="bk-detail-cover">' + booksCover(a, i) + '</div><div class="bk-detail-txt"><div class="kicker">' + esc(a.topic) + ' · ' + esc(a.source) + '</div><h2>' + esc(a.title) + '</h2><p>' + esc(a.desc) + '</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + a.url + '" target="_blank" rel="noopener">Read article ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="copyText(\'' + a.url + '\',\'Link copied\')">' + sym('link', 13) + ' Copy link</button></div></div></div>';
  page.scrollTop = 0;
}

/* ---- js/apps/mail.js ---- */
// ===== MAIL (compose → opens the visitor's own mail client via mailto:) =====
// This is a static site with no backend, so "Send" hands the message to the visitor's mail app
// (and always offers Copy email as a fallback) rather than pretending to deliver it.
var mailDraft = { name: '', from: '', subject: '', body: '' };

function getMailContent() {
  return '<div class="ml-bar win-drag"><div class="ml-title">New Message</div>' +
      '<div class="ml-actions" data-nodrag><button class="tb-btn" aria-label="Discard draft" title="Discard" onclick="mailDiscard()">' + sym('xmark', 15) + '</button>' +
      '<button class="btn btn-primary btn-send" id="ml-send" onclick="mailSend()">' + sym('send', 14) + ' Send</button></div></div>' +
    '<div class="ml-body" id="ml-body">' +
      '<div class="ml-form" id="ml-form">' +
        '<div class="ml-field"><label>To:</label><span class="ml-chip"><img src="' + PERSON.avatar + '" alt="">' + PERSON.name + ' <i>&lt;' + PERSON.email + '&gt;</i></span></div>' +
        '<div class="ml-field"><label for="ml-name">Name:</label><input id="ml-name" placeholder="Your name" autocomplete="name" oninput="mailKeep()"></div>' +
        '<div class="ml-field"><label for="ml-from">From:</label><input id="ml-from" type="email" placeholder="you@example.com" autocomplete="email" oninput="mailKeep()"></div>' +
        '<div class="ml-field"><label for="ml-subject">Subject:</label><input id="ml-subject" placeholder="Let’s work together" oninput="mailKeep()"></div>' +
        '<textarea class="ml-text" id="ml-text" placeholder="Hi Jothibasu, …" oninput="mailKeep()"></textarea>' +
        '<div class="ml-foot"><span>Sending opens your mail app with this message ready to go.</span>' +
          '<div class="ml-alt"><button class="pill" onclick="copyText(PERSON.email,\'Email copied\')">Copy email</button><a class="pill" href="' + PERSON.links.linkedin + '" target="_blank" rel="noopener">LinkedIn</a></div></div>' +
      '</div>' +
      '<div class="ml-done" id="ml-done"><div class="ml-done-ico">' + sym('check', 34) + '</div><h2>Draft ready</h2><p>Your mail app should open with the message addressed to <b>' + PERSON.email + '</b>. If nothing opened, copy my address and send it from anywhere.</p>' +
        '<div class="row"><button class="btn btn-primary" onclick="copyText(PERSON.email,\'Email copied\')">Copy email</button><button class="btn" onclick="mailAgain()">Write another</button></div></div>' +
    '</div>';
}

function initMail(el, opts) {
  var o = opts || {};
  if (o.subject) mailDraft.subject = o.subject;
  if (o.body) mailDraft.body = o.body;
  mailRestore();
  var f = document.getElementById(mailDraft.name ? (mailDraft.from ? 'ml-subject' : 'ml-from') : 'ml-name');
  if (f) setTimeout(function () { f.focus(); }, 80);
}
function mailOpen(o) {
  if (!o) return;
  if (o.subject) mailDraft.subject = o.subject;
  if (o.body) mailDraft.body = o.body;
  mailRestore();
}

function mailRestore() {
  var set = function (id, v) { var n = document.getElementById(id); if (n) n.value = v || ''; };
  set('ml-name', mailDraft.name); set('ml-from', mailDraft.from); set('ml-subject', mailDraft.subject); set('ml-text', mailDraft.body);
}
function mailKeep() {
  var v = function (id) { var n = document.getElementById(id); return n ? n.value : ''; };
  mailDraft = { name: v('ml-name'), from: v('ml-from'), subject: v('ml-subject'), body: v('ml-text') };
}

function mailShake(id) {
  var n = document.getElementById(id);
  if (!n) return;
  n.classList.remove('shake'); void n.offsetWidth; n.classList.add('shake');
  n.focus();
  setTimeout(function () { n.classList.remove('shake'); }, 500);
}

function mailSend() {
  mailKeep();
  var d = mailDraft;
  if (!d.name.trim()) return mailShake('ml-name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.from.trim())) return mailShake('ml-from');
  if (!d.body.trim()) return mailShake('ml-text');
  var subject = d.subject.trim() || 'Hello from your portfolio';
  var body = d.body.trim() + '\n\n— ' + d.name.trim() + ' (' + d.from.trim() + ')';
  var url = 'mailto:' + PERSON.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  var form = document.getElementById('ml-form'), done = document.getElementById('ml-done'), body_ = document.getElementById('ml-body');
  if (body_) body_.classList.add('sent');
  if (form) form.classList.add('flying');
  setTimeout(function () { if (done) done.classList.add('show'); }, 380);
  showNotification(appIconSrc('mail'), 'Mail', 'Opening your mail app…', 'Message to ' + PERSON.name + ' is ready to send.');
  setTimeout(function () { window.location.href = url; }, 420);
}

function mailAgain() {
  mailDraft = { name: mailDraft.name, from: mailDraft.from, subject: '', body: '' };
  var form = document.getElementById('ml-form'), done = document.getElementById('ml-done'), body = document.getElementById('ml-body');
  if (body) body.classList.remove('sent');
  if (form) form.classList.remove('flying');
  if (done) done.classList.remove('show');
  mailRestore();
}

function mailDiscard() {
  mailDraft = { name: mailDraft.name, from: mailDraft.from, subject: '', body: '' };
  mailRestore();
  showToast('Draft discarded');
}

/* ---- js/apps/terminal/shell-commands.js ---- */
/* Terminal: shell commands. Each gets out(html) and its arguments. */
var TERM_RUN = Object.assign(Object.create(null), {
  help: function (out) {
    out([tHead('Portfolio commands'), tCmd('about', 'who I am'), tCmd('whoami', 'one-liner'), tCmd('projects', 'production ecosystems'), tCmd('playgrounds', 'interactive labs'),
      tCmd('skills', 'tools & technologies'), tCmd('experience', 'career timeline'), tCmd('education', 'academics'), tCmd('writing', 'articles'), tCmd('testimonials', 'what people say'),
      tCmd('contact', 'ways to reach me'), tCmd('resume', 'download my resume'), '', tHead('Shell'),
      tCmd('ls / cd / cat', 'browse the virtual filesystem'), tCmd('open &lt;name&gt;', 'open an app, project or playground'), tCmd('theme &lt;mode&gt;', 'light | dark | auto'),
      tCmd('wallpaper &lt;n&gt;', WALLPAPERS.map(function (w) { return w.id; }).join(' | ')), tCmd('neofetch', 'system info'), tCmd('history', 'previous commands'), tCmd('clear', 'clear the screen  (⌃L)'), '',
      '<span class="t-dim">Tip: press Tab to autocomplete, ↑ for history.</span>'].join('\n'));
  },
  pwd: function (out) { out('/Users/jothibasu' + (term.cwd.length ? '/' + term.cwd.join('/') : '')); },
  ls: function (out, args) {
    var node = args[0] && termFS()[args[0].replace(/\/$/, '')] && !term.cwd.length ? termFS()[args[0].replace(/\/$/, '')] : termNode(term.cwd);
    if (!node) { out('<span class="t-red">ls: no such file or directory</span>'); return; }
    var names = Object.keys(node);
    out(names.map(function (n) { var isDir = !node[n].kind; return isDir ? '<span class="t-blue">' + n + '/</span>' : n.indexOf('.app') > -1 ? '<span class="t-green">' + n + '</span>' : n; }).join('   '));
  },
  cd: function (out, args) {
    var t = (args[0] || '').replace(/\/$/, '');
    if (!t || t === '~' || t === '/') term.cwd = [];
    else if (t === '..') term.cwd.pop();
    else if (!term.cwd.length && termFS()[t] && !termFS()[t].kind) term.cwd = [t];
    else out('<span class="t-red">cd: no such file or directory: ' + esc(t) + '</span>');
  },
  cat: function (out, args) {
    var f = args[0], dir = termNode(term.cwd) || {};
    if (!f) { out('<span class="t-red">usage: cat &lt;file&gt;</span>'); return; }
    var item = dir[f];
    if (!item || !item.kind) { out('<span class="t-red">cat: ' + esc(f) + ': No such file</span>'); return; }
    out(termCat(item));
  },
  open: function (out, args) {
    var name = (args.join(' ') || '').trim();
    if (!name) { out('<span class="t-red">usage: open &lt;app | file&gt;</span>'); return; }
    var dir2 = termNode(term.cwd) || {};
    if (dir2[name] && dir2[name].kind) { termOpenItem(dir2[name]); return; }
    var key = name.toLowerCase().replace(/\.app$/, '');
    var aliases = { contact: 'mail', about: 'notes', textedit: 'notes', 'system settings': 'settings', writing: 'books', testimonials: 'messages', projects: 'finder' };
    var id = APPS[key] ? key : aliases[key];
    if (id) { openOrFocusWindow(id, id === 'finder' && key === 'projects' ? { loc: 'projects' } : undefined); out('Opening ' + APPS[id].name + '…'); return; }
    var p = PROJECTS.find(function (x) { return slug(x.name) === slug(key); });
    if (p) { openOrFocusWindow('finder', { project: p.id }); out('Opening ' + esc(p.name) + '…'); return; }
    var l = LABS.find(function (x) { return slug(x.name) === slug(key); });
    if (l) { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace(/\/$/, '') }); out('Opening ' + esc(l.name) + '…'); return; }
    out('<span class="t-red">open: ' + esc(name) + ': not found</span>');
  },
  theme: function (out, args) {
    var m = (args[0] || '').toLowerCase();
    if (['light', 'dark', 'auto'].indexOf(m) === -1) { out('usage: theme <light|dark|auto>   <span class="t-dim">(current: ' + prefs.theme + ')</span>'); return; }
    setThemePref(m); out('Appearance set to ' + m + '.');
  },
  wallpaper: function (out, args) {
    var w = (args[0] || '').toLowerCase();
    if (!setWallpaper(w)) out('usage: wallpaper <' + WALLPAPERS.map(function (x) { return x.id; }).join('|') + '>   <span class="t-dim">(current: ' + prefs.wallpaper + ')</span>'); else out('Wallpaper set to ' + w + '.');
  },
  neofetch: function (out) { out(termNeofetch()); },
  history: function (out) {
    out(term.hist.slice().reverse().map(function (h, i) { return '  <span class="t-dim">' + String(i + 1).padStart(3) + '</span>  ' + esc(h); }).join('\n'));
  },
  date: function (out) { out(new Date().toString()); },
  uptime: function (out) { var s = Math.floor((Date.now() - term.started) / 1000); out('up ' + Math.floor(s / 60) + ' min, ' + (s % 60) + ' sec, 1 user'); },
  echo: function (out, args) { out(esc(args.join(' '))); },
  clear: function (out) { if (term.out) term.out.innerHTML = ''; },
  exit: function (out) { closeWindow('terminal'); },
  sudo: function (out, args) {
    if (/hire/.test(args.join(' '))) { out('<span class="t-green">[sudo] permission granted ✓</span>\nBest decision of the quarter. Opening Mail…'); setTimeout(function () { openOrFocusWindow('mail', { subject: 'Let’s work together', body: 'Hi Jothibasu,\n\nI found your portfolio and would love to talk.\n' }); }, 700); }
    else out('<span class="t-red">jothibasu is not in the sudoers file. This incident will be reported.</span>  <span class="t-dim">(try: sudo hire jothibasu)</span>');
  }
});

/* ---- js/apps/terminal/portfolio-commands.js ---- */
/* Terminal: commands about Jothibasu and his work. */
Object.assign(TERM_RUN, {
  about: function (out) { out(tHead(PERSON.name) + ' — ' + PERSON.role + '\n' + esc(PERSON.bio) + '\n\n' + esc(PERSON.philosophy)); },
  whoami: function (out) { out('jothibasu — ' + PERSON.role + ', currently ' + EXPERIENCE[0].role + ' at ' + EXPERIENCE[0].company); },
  projects: function (out) {
    out(tHead('Projects (' + PROJECTS.length + ')') + '\n' + PROJECTS.map(function (p) { return '  <span class="t-green">' + p.name.padEnd(20) + '</span><span class="t-dim">' + p.kind.padEnd(8) + '</span>' + esc(p.category); }).join('\n') + '\n\n<span class="t-dim">open &lt;name&gt; to Quick Look · e.g. open smart-audit</span>');
  },
  playgrounds: function (out) {
    out(tHead('Playgrounds (' + LABS.length + ')') + '\n' + LABS.map(function (l) { return '  <span style="color:' + l.c1 + '">&#9632;</span> <span class="t-green">' + l.name.padEnd(26) + '</span><span class="t-dim">' + l.topic + '</span>'; }).join('\n'));
  },
  skills: function (out) {
    out(tHead('Development') + '\n  ' + SKILLS.development.map(function (s) { return s[0]; }).join(' · ') + '\n\n' + tHead('Design') + '\n  ' + SKILLS.design.map(function (s) { return s[0]; }).join(' · '));
  },
  experience: function (out) {
    out(EXPERIENCE.map(function (x) { return '<span class="t-green">' + esc(x.role) + '</span> <span class="t-dim">@</span> ' + esc(x.company) + '\n  <span class="t-dim">' + x.period + '</span>'; }).join('\n\n'));
  },
  education: function (out) {
    out(EDUCATION.map(function (e) { return '<span class="t-green">' + esc(e.degree) + '</span>\n  ' + esc(e.school) + ' <span class="t-dim">· ' + e.period + ' · ' + esc(e.note) + '</span>'; }).join('\n\n'));
  },
  writing: function (out) {
    out(ARTICLES.map(function (a) { return '  <span class="t-green">' + esc(a.title) + '</span>\n    <span class="t-dim">' + esc(a.topic) + ' · ' + esc(a.source) + '</span>'; }).join('\n') + '\n\n<span class="t-dim">open books</span>');
  },
  testimonials: function (out) {
    var t2 = TESTIMONIALS[Math.floor(Math.random() * TESTIMONIALS.length)];
    out('<span class="t-dim">“</span>' + esc(t2.text) + '<span class="t-dim">”</span>\n  — <span class="t-green">' + esc(t2.name) + '</span>, ' + esc(t2.role) + ', ' + esc(t2.org) + '\n\n<span class="t-dim">run again for another · open messages</span>');
  },
  contact: function (out) {
    out('  email     <span class="t-blue">' + PERSON.email + '</span>\n  github    <span class="t-blue">' + PERSON.links.github.replace('https://', '') + '</span>\n  github(sa) <span class="t-blue">' + PERSON.links.githubWork.replace('https://', '') + '</span>\n  linkedin  <span class="t-blue">' + PERSON.links.linkedin.replace('https://www.', '') + '</span>\n  medium    <span class="t-blue">' + PERSON.links.medium.replace('https://', '') + '</span>\n\n<span class="t-dim">open mail to write a message</span>');
  },
  resume: function (out) { out('Downloading Jothibasu_New.pdf…'); window.open(PERSON.resume, '_blank'); }
});
TERM_RUN.labs = TERM_RUN.playgrounds;
TERM_RUN.social = TERM_RUN.contact;

/* ---- js/apps/terminal/files.js ---- */
/* Terminal: the virtual filesystem. */
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

function termFS() {
  var projects = {}, labs = {}, writing = {};
  PROJECTS.forEach(function (p) { projects[slug(p.name) + '.md'] = { kind: 'project', ref: p }; });
  LABS.forEach(function (l) { labs[slug(l.name) + '.app'] = { kind: 'lab', ref: l }; });
  ARTICLES.forEach(function (a) { writing[slug(a.title).slice(0, 36) + '.txt'] = { kind: 'article', ref: a }; });
  return {
    Projects: projects, Playgrounds: labs, Writing: writing,
    Documents: { 'Jothibasu_Resume.pdf': { kind: 'pdf' }, 'README.md': { kind: 'readme' } },
    Applications: Object.keys(APPS).filter(function (k) { return k !== 'textedit'; }).reduce(function (o, k) { o[APPS[k].name.replace(/\s+/g, '') + '.app'] = { kind: 'app', ref: k }; return o; }, {})
  };
}

function termNode(path) {
  var n = termFS();
  for (var i = 0; i < path.length; i++) { if (!n || n[path[i]] === undefined || n[path[i]].kind) return null; n = n[path[i]]; }
  return n;
}

function termCat(item) {
  if (item.kind === 'project') { var p = item.ref; return tHead('# ' + esc(p.name)) + '  <span class="t-dim">' + esc(p.category) + '</span>\n\n' + esc(p.desc) + '\n\n' + tHead('Role') + '  ' + esc(p.role) + '\n' + tHead('Stack') + ' ' + esc(p.tech.join(', ')) + '\n' + tHead('Features') + '\n' + p.features.map(function (f) { return '  • ' + esc(f[0] + ': ' + f[1]); }).join('\n') + (p.link ? '\n\n' + '<span class="t-blue">' + p.link + '</span>' : ''); }
  if (item.kind === 'lab') return tHead(esc(item.ref.name)) + '\n' + esc(item.ref.desc) + '\n\n<span class="t-dim">open ' + slug(item.ref.name) + '</span>';
  if (item.kind === 'article') return tHead(esc(item.ref.title)) + '\n' + esc(item.ref.desc) + '\n\n<span class="t-blue">' + item.ref.url + '</span>';
  if (item.kind === 'readme') return tHead('# Hello 👋') + '\nThis is an interactive macOS-style portfolio built with vanilla HTML, CSS & JS.\nTry: <span class="t-green">projects</span>, <span class="t-green">open messages</span>, <span class="t-green">sudo hire jothibasu</span>';
  if (item.kind === 'pdf') return '<span class="t-dim">Binary file — use</span> <span class="t-green">resume</span> <span class="t-dim">to download.</span>';
  return '<span class="t-dim">Application bundle</span>';
}

function termOpenItem(item) {
  if (item.kind === 'project') openOrFocusWindow('finder', { project: item.ref.id });
  else if (item.kind === 'lab') openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + item.ref.path.replace(/\/$/, '') });
  else if (item.kind === 'article') window.open(item.ref.url, '_blank');
  else if (item.kind === 'pdf') window.open(PERSON.resume, '_blank');
  else if (item.kind === 'app') openOrFocusWindow(item.ref);
  else if (item.kind === 'readme') termPrint(termCat(item));
  termPrint('Opening…');
}

function termNeofetch() {
  var logo = [
    '                    <span class="t-green">\'c.</span>', '                 <span class="t-green">,xNMM.</span>', '               <span class="t-green">.OMMMMo</span>', '               <span class="t-green">OMMM0,</span>',
    '     <span class="t-green">.;loddo:\' loolloddol;.</span>', '   <span class="t-yellow">cKMMMMMMMMMMNWMMMMMMMMMM0:</span>', ' <span class="t-yellow">.KMMMMMMMMMMMMMMMMMMMMMMMWd.</span>',
    ' <span class="t-red">XMMMMMMMMMMMMMMMMMMMMMMMX.</span>', '<span class="t-red">;MMMMMMMMMMMMMMMMMMMMMMMM:</span>', '<span class="t-magenta">:MMMMMMMMMMMMMMMMMMMMMMMM:</span>',
    '<span class="t-magenta">.MMMMMMMMMMMMMMMMMMMMMMMMX.</span>', ' <span class="t-blue">kMMMMMMMMMMMMMMMMMMMMMMMMWd.</span>', ' <span class="t-blue">\'XMMMMMMMMMMMMMMMMMMMMMMMMMMk</span>', '  <span class="t-blue">\'XMMMMMMMMMMMMMMMMMMMMKl.</span>',
    '    <span class="t-blue">\'0MMMMMMMMMMMMMMMMMNd.</span>'];
  var up = Math.max(1, Math.floor((Date.now() - term.started) / 60000));
  var info = [
    '<span class="t-green">jothibasu</span><span class="t-dim">@</span><span class="t-green">macbook-pro</span>', '<span class="t-dim">────────────────────────</span>',
    '<span class="t-yellow">Role</span>       ' + PERSON.role, '<span class="t-yellow">Company</span>    ' + EXPERIENCE[0].company, '<span class="t-yellow">Experience</span> ' + yearsExperience() + '+ years',
    '<span class="t-yellow">Projects</span>   ' + PROJECTS.length + ' shipped · ' + LABS.length + ' playgrounds', '<span class="t-yellow">Stack</span>      React · Node.js · Cloud',
    '<span class="t-yellow">Uptime</span>     ' + up + ' min', '<span class="t-yellow">Shell</span>      zsh 5.9', '<span class="t-yellow">Theme</span>      ' + currentTheme + ' · ' + prefs.accent,
    '<span class="t-yellow">Resolution</span> ' + window.innerWidth + '×' + window.innerHeight, '',
    '<span style="color:#ff5f57">███</span><span style="color:#febc2e">███</span><span style="color:#28c840">███</span><span style="color:#0a84ff">███</span><span style="color:#bf5af2">███</span>'];
  return '<div class="nf"><pre class="nf-logo">' + logo.join('\n') + '</pre><pre class="nf-info">' + info.join('\n') + '</pre></div>';
}

/* ---- js/apps/terminal.js ---- */
// ===== TERMINAL =====
// zsh-style REPL with a small virtual filesystem generated from the portfolio data.
var term = { cwd: [], hist: [], hi: -1, out: null, input: null, started: Date.now(), typing: null };

var TERM_COMMANDS = ['help', 'about', 'whoami', 'ls', 'cd', 'pwd', 'cat', 'open', 'projects', 'playgrounds', 'skills', 'experience', 'education',
  'writing', 'testimonials', 'contact', 'resume', 'theme', 'wallpaper', 'neofetch', 'history', 'date', 'uptime', 'echo', 'clear', 'exit', 'sudo'];
function termPrompt() { return '<span class="t-user">jothibasu</span><span class="t-dim">@</span><span class="t-host">macbook-pro</span> <span class="t-path">' + (term.cwd.length ? '~/' + term.cwd.join('/') : '~') + '</span> <span class="t-sig">%</span> '; }

function getTerminalContent() {
  return '<div class="tm-bar win-drag"><div class="tm-title">' + sym('folder', 13) + ' jothibasu — -zsh — 80×24</div></div>' +
    '<div class="tm-scroll" id="tm-scroll" onclick="termFocus()">' +
      '<div class="tm-out" id="tm-out"></div>' +
      '<div class="tm-line"><span id="tm-prompt"></span><input class="tm-input" id="tm-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Terminal input" onkeydown="termKeydown(event)"></div>' +
    '</div>';
}

function termFocus() { var s = window.getSelection && window.getSelection(); if (s && s.toString()) return; if (term.input) term.input.focus({ preventScroll: true }); }
function terminalOpen() { termFocus(); }

function initTerminal() {
  term.out = document.getElementById('tm-out');
  term.input = document.getElementById('tm-input');
  term.cwd = [];
  term.started = term.started || Date.now();
  document.getElementById('tm-prompt').innerHTML = termPrompt();
  var d = new Date();
  termPrint('<span class="t-dim">Last login: ' + d.toDateString().slice(0, 10) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' on ttys001</span>\nType <span class="t-green">help</span> to see what you can do.\n');
  termFocus();
  // Typed intro: shows how it works, cancelled the moment the visitor types.
  var cmd = 'neofetch', i = 0;
  term.typing = setInterval(function () {
    if (!term.input || !document.body.contains(term.input)) { clearInterval(term.typing); return; }
    if (i < cmd.length) { term.input.value += cmd[i++]; return; }
    clearInterval(term.typing); term.typing = null;
    var v = term.input.value; term.input.value = '';
    termExec(v);
  }, 85);
}

function termPrint(html) {
  if (!term.out) return;
  var d = document.createElement('div');
  d.className = 'tm-row';
  d.innerHTML = html;
  term.out.appendChild(d);
  var s = document.getElementById('tm-scroll');
  if (s) s.scrollTop = s.scrollHeight;
}

function termExec(cmd) {
  termPrint(termPrompt() + esc(cmd));
  var c = cmd.trim();
  if (c) { term.hist.unshift(c); term.hi = -1; termRun(c); }
  var p = document.getElementById('tm-prompt'); if (p) p.innerHTML = termPrompt();
}

function termKeydown(e) {
  var inp = term.input;
  if (term.typing) { clearInterval(term.typing); term.typing = null; if (e.key.length === 1) inp.value = ''; }
  if (e.key === 'Enter') { var v = inp.value; inp.value = ''; termExec(v); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (term.hi < term.hist.length - 1) inp.value = term.hist[++term.hi]; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); if (term.hi > 0) inp.value = term.hist[--term.hi]; else { term.hi = -1; inp.value = ''; } }
  else if (e.key === 'Tab') { e.preventDefault(); termTab(); }
  else if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); term.out.innerHTML = ''; }
  else if (e.ctrlKey && e.key.toLowerCase() === 'c') { e.preventDefault(); termPrint(termPrompt() + esc(inp.value) + '<span class="t-dim">^C</span>'); inp.value = ''; }
}

function termTab() {
  var inp = term.input, val = inp.value;
  var parts = val.split(/\s+/);
  var cands;
  if (parts.length <= 1) cands = TERM_COMMANDS;
  else {
    var base = parts[0];
    if (base === 'cd') cands = Object.keys(termFS()).filter(function () { return !term.cwd.length; }).concat(['..']);
    else if (base === 'cat' || base === 'open') cands = Object.keys(termNode(term.cwd) || {}).concat(Object.keys(APPS).filter(function (k) { return k !== 'textedit'; }));
    else if (base === 'theme') cands = ['light', 'dark', 'auto'];
    else if (base === 'wallpaper') cands = WALLPAPERS.map(function (w) { return w.id; });
    else cands = [];
  }
  var last = parts[parts.length - 1];
  var m = cands.filter(function (c) { return c.toLowerCase().indexOf(last.toLowerCase()) === 0; });
  if (m.length === 1) { parts[parts.length - 1] = m[0]; inp.value = parts.join(' ') + (parts.length === 1 ? ' ' : ''); }
  else if (m.length > 1) { termPrint(termPrompt() + esc(val)); termPrint('<span class="t-dim">' + m.map(esc).join('   ') + '</span>'); }
}

function tHead(s) { return '<span class="t-yellow">' + s + '</span>'; }
function tCmd(c, d) { return '  <span class="t-green">' + c + '</span>' + ' '.repeat(Math.max(1, 16 - c.replace(/&lt;|&gt;/g, '.').length)) + '<span class="t-dim">' + d + '</span>'; }

function termRun(cmd) {
  var parts = cmd.split(/\s+/), run = TERM_RUN[parts[0].toLowerCase()];
  if (run) run(termPrint, parts.slice(1)); else termPrint('<span class="t-red">zsh: command not found: ' + esc(parts[0]) + '</span>');
}

/* ---- js/apps/settings.js ---- */
// ===== SYSTEM SETTINGS =====
var settingsState = { pane: 'appearance' };
var SETTINGS_PANES = [
  { id: 'appearance', label: 'Appearance', sym: 'paint',   c: '#0A84FF' },
  { id: 'wallpaper',  label: 'Wallpaper',  sym: 'sun',     c: '#30B94D' },
  { id: 'dock',       label: 'Desktop & Dock', sym: 'dock', c: '#5E5CE6' },
  { id: 'displays',   label: 'Displays',   sym: 'display', c: '#FF9F0A' },
  { id: 'about',      label: 'About',      sym: 'info',    c: '#8E8E93' }
];

function getSettingsContent() {
  return '<div class="st-side">' +
      '<div class="st-side-top win-drag"></div>' +
      '<button class="st-profile" onclick="openOrFocusWindow(\'notes\',{note:\'about\'})"><img src="' + PERSON.avatar + '" alt=""><span><b>' + PERSON.name + '</b><i>' + PERSON.role + '</i></span></button>' +
      '<div class="st-list">' + SETTINGS_PANES.map(function (p) {
        return '<button class="st-row" data-pane="' + p.id + '" onclick="settingsGo(\'' + p.id + '\')"><span class="st-ico" style="background:' + p.c + '">' + sym(p.sym, 13) + '</span>' + p.label + '</button>';
      }).join('') + '</div>' +
    '</div>' +
    '<div class="st-main"><div class="st-bar win-drag"><button class="tb-btn" aria-label="Back" onclick="settingsGo(\'appearance\')">' + sym('chevL') + '</button><div class="st-bar-title" id="st-title">Appearance</div></div>' +
    '<div class="st-page" id="st-page"></div></div>';
}

function initSettings(el, opts) { settingsGo((opts && opts.pane) || settingsState.pane || 'appearance'); }
function settingsOpen(o) { if (o && o.pane) settingsGo(o.pane); }

function settingsGo(id) {
  var meta = SETTINGS_PANES.find(function (p) { return p.id === id; }) || SETTINGS_PANES[0];
  settingsState.pane = meta.id;
  var page = document.getElementById('st-page');
  if (!page) return;
  document.querySelectorAll('.st-row').forEach(function (r) { r.classList.toggle('selected', r.getAttribute('data-pane') === meta.id); });
  document.getElementById('st-title').textContent = meta.label;
  var fn = { appearance: stAppearance, wallpaper: stWallpaper, dock: stDock, displays: stDisplays, about: stAbout }[meta.id];
  page.innerHTML = '<div class="fade-in">' + fn() + '</div>';
  page.scrollTop = 0;
  refreshSettingsUI();
}

function stAppearance() {
  var card = function (mode, label) {
    return '<button class="ap-card" data-theme-pref="' + mode + '" onclick="setThemePref(\'' + mode + '\')"><div class="ap-prev ap-' + mode + '"><i></i><i></i><i></i><b></b></div><span>' + label + '</span></button>';
  };
  return '<div class="st-group"><div class="st-label">Appearance</div><div class="ap-row">' + card('light', 'Light') + card('dark', 'Dark') + card('auto', 'Auto') + '</div></div>' +
    '<div class="st-group"><div class="st-item"><div><b>Accent color</b><small>Applies to buttons, selections and highlights</small></div>' +
      '<div class="swatches">' + Object.keys(ACCENTS).map(function (k) { return '<button class="sw" data-accent="' + k + '" title="' + ACCENTS[k].name + '" aria-label="' + ACCENTS[k].name + '" style="--c:' + ACCENTS[k].hex + '" onclick="setAccent(\'' + k + '\')"></button>'; }).join('') + '</div></div></div>';
}

function stWallpaper() {
  return '<div class="st-group"><div class="wp-current wp-art" id="wp-current" data-wp="' + prefs.wallpaper + '"><span id="wp-current-name"></span></div></div>' +
    '<div class="st-group"><div class="st-label">Wallpapers</div><div class="wp-grid">' + WALLPAPERS.map(function (w) {
      return '<button class="wp-item" data-wp-id="' + w.id + '" onclick="setWallpaper(\'' + w.id + '\')"><div class="wp-thumb wp-art" data-wp="' + w.id + '"></div><span>' + w.name + '</span></button>';
    }).join('') + '</div></div><p class="st-note">Aurora, Dune, Horizon and Graphite adapt to Light and Dark appearance.</p>';
}

function stDock() {
  return '<div class="st-group">' +
    '<div class="st-item"><div><b>Size</b></div><div class="st-ctl"><small>Small</small><input type="range" min="40" max="72" step="1" value="' + prefs.dockSize + '" class="slider" oninput="setDockSize(this.value)"><small>Large</small></div></div>' +
    '<div class="st-item"><div><b>Magnification</b><small>Icons grow as the pointer moves across the Dock</small></div><button class="switch" id="sw-mag" role="switch" aria-checked="' + prefs.dockMag + '" onclick="setDockMagnify(!prefs.dockMag);refreshSettingsUI()"><i></i></button></div>' +
    '</div>';
}

function stDisplays() {
  return '<div class="st-group"><div class="st-item"><div><b>Brightness</b><small>Dims the whole desktop</small></div><div class="st-ctl"><span class="sun-s">' + sym('sun', 12) + '</span><input type="range" min="40" max="100" value="' + prefs.brightness + '" class="slider js-brightness" oninput="setBrightness(this.value)"><span class="sun-l">' + sym('sun', 17) + '</span></div></div></div>' +
    '<div class="st-group"><div class="st-item"><div><b>Resolution</b><small>Matches your browser window</small></div><span class="st-val">' + window.innerWidth + ' × ' + window.innerHeight + '</span></div></div>';
}

function stAbout() {
  var apps = Object.keys(APPS).filter(function (k) { return k !== 'textedit'; }).length;
  return '<div class="ab-card"><img src="assets/images/macOS/apple.svg" class="ab-logo" alt="">' +
    '<h2>Jothibasu’s Portfolio</h2><div class="ab-ver">macOS-inspired · Liquid Glass</div>' +
    '<dl><dt>Designer & engineer</dt><dd>' + PERSON.name + '</dd><dt>Role</dt><dd>' + PERSON.role + '</dd><dt>Applications</dt><dd>' + apps + '</dd><dt>Projects</dt><dd>' + PROJECTS.length + ' production · ' + LABS.length + ' playgrounds</dd><dt>Built with</dt><dd>Vanilla HTML, CSS &amp; JavaScript — zero dependencies</dd></dl>' +
    '<div class="row"><button class="btn btn-primary" onclick="handleAction(\'main-portfolio\')">Switch to Classic View</button><button class="btn" onclick="handleAction(\'resume\')">Resume</button></div></div>' +
    '<p class="st-note">Tip: press <kbd>⌘</kbd><kbd>K</kbd> or <kbd>/</kbd> for Spotlight, and <kbd>⌃</kbd><kbd>⌘</kbd><kbd>Q</kbd> to lock the screen.</p>';
}

function refreshSettingsUI() {
  document.querySelectorAll('[data-theme-pref]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-theme-pref') === prefs.theme); });
  document.querySelectorAll('[data-accent]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-accent') === prefs.accent); });
  document.querySelectorAll('[data-wp-id]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-wp-id') === prefs.wallpaper); });
  var cur = document.getElementById('wp-current');
  if (cur) { cur.setAttribute('data-wp', prefs.wallpaper); var n = WALLPAPERS.find(function (w) { return w.id === prefs.wallpaper; }); var nm = document.getElementById('wp-current-name'); if (nm && n) nm.textContent = n.name; }
  var sw = document.getElementById('sw-mag');
  if (sw) { sw.setAttribute('aria-checked', String(!!prefs.dockMag)); sw.classList.toggle('on', !!prefs.dockMag); }
}

/* ---- js/components/window-manager/lifecycle.js ---- */
/* Opening, focusing and closing windows. */
function openOrFocusWindow(id, opts) {
  if (id === 'textedit') id = 'notes';
  if (id === 'contact') id = 'mail';
  var app = APPS[id];
  if (!app) return null;
  var w = windows.get(id);
  if (w) {
    if (w.minimized) restoreWindow(id);
    else focusWindow(id);
    if (opts && app.open) app.open(opts);
    return w.el;
  }
  return createWindow(id, opts);
}

function createWindow(id, opts) {
  var app = APPS[id];
  var vw = window.innerWidth, vh = window.innerHeight;
  var width = Math.min(app.w, vw - 32);
  var height = Math.min(app.h, vh - MENUBAR_H - dockReserve() + 40);
  var n = windows.size;
  var left = Math.max(12, Math.round((vw - width) / 2) + ((n % 6) - 2) * 28);
  var top = Math.max(MENUBAR_H + 10, Math.round((vh - height) / 2 - 24) + ((n % 6) - 2) * 24);

  var el = document.createElement('div');
  el.className = 'window app-' + id;
  el.id = 'win-' + id;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', app.name);
  el.style.cssText = 'width:' + width + 'px;height:' + height + 'px;left:' + left + 'px;top:' + top + 'px;z-index:' + (++zTop) + ';';
  el.innerHTML =
    '<div class="tl-group" data-nodrag>' +
      '<button class="tl tl-red" aria-label="Close" onclick="closeWindow(\'' + id + '\')"></button>' +
      '<button class="tl tl-yellow" aria-label="Minimize" onclick="minimizeWindow(\'' + id + '\')"></button>' +
      '<button class="tl tl-green" aria-label="Zoom" onclick="toggleMaxWindow(\'' + id + '\')"></button>' +
    '</div>' +
    '<div class="win-body" id="body-' + id + '">' + app.content() + '</div>' +
    ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(function (d) { return '<div class="rz rz-' + d + '" data-dir="' + d + '"></div>'; }).join('');

  document.body.appendChild(el);
  var rec = { id: id, el: el, minimized: false, maximized: false, origRect: null, snapped: false };
  windows.set(id, rec);
  focusWindow(id);
  updateDockDot(id, true);
  dockBounce(id);
  if (app.init) app.init(el, opts || {});
  updateWindowMenu();
  return el;
}

function focusWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  windows.forEach(function (x) { x.el.classList.add('inactive'); });
  w.el.classList.remove('inactive');
  w.el.style.zIndex = ++zTop;
  setActiveApp(id);
}

function topWindowId(excludeId) {
  var top = null, topZ = -1;
  windows.forEach(function (w) {
    if (w.minimized || w.id === excludeId) return;
    var z = parseInt(w.el.style.zIndex, 10) || 0;
    if (z > topZ) { topZ = z; top = w.id; }
  });
  return top;
}

function closeWindow(id) {
  var w = windows.get(id);
  if (!w || w.closing) return;
  w.closing = true;
  var done = function () {
    if (w.el.parentNode) w.el.parentNode.removeChild(w.el);
    windows.delete(id);
    updateDockDot(id, false);
    if (typeof onWindowClosed === 'function') onWindowClosed(id);
    var next = topWindowId();
    if (next) focusWindow(next); else setActiveApp('finder');
    updateWindowMenu();
  };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !w.el.animate) return done();
  w.el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.94)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
}

/* ---------- Active app / menus / cycling ---------- */
function setActiveApp(id) {
  activeApp = id;
  if (typeof renderAppMenu === 'function') renderAppMenu(id);
  var dock = document.querySelectorAll('.dock-item');
  dock.forEach(function (d) { d.classList.toggle('is-active', d.id === 'dock-' + id && windows.has(id)); });
  if (typeof updateWindowMenu === 'function') updateWindowMenu();
}

/* ---- js/components/window-manager/minimize.js ---- */
/* Minimizing to the Dock and back. */
function dockTargetPoint(id) {
  var icon = document.querySelector('#dock-' + id + ' .dock-icon-wrap') || document.getElementById('dock');
  if (!icon || icon.offsetParent === null && !isMobileViewport()) return { x: window.innerWidth / 2, y: window.innerHeight };
  var r = icon.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function minimizeWindow(id) {
  var w = windows.get(id);
  if (!w || w.minimized) return;
  w.minimized = true;
  var r = w.el.getBoundingClientRect();
  var t = dockTargetPoint(id);
  var dx = t.x - (r.left + r.width / 2), dy = t.y - (r.top + r.height / 2);
  var finish = function () { w.el.style.display = 'none'; };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !w.el.animate) finish();
  else {
    var a = w.el.animate([
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'translate(' + dx * 0.5 + 'px,' + dy * 0.5 + 'px) scale(0.55, 0.35)', opacity: 0.9, offset: 0.55 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.06)', opacity: 0, offset: 1 }
    ], { duration: 480, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    a.onfinish = function () { finish(); a.cancel(); };
  }
  var dot = document.getElementById('dock-' + id);
  if (dot) dot.classList.add('is-minimized');
  var next = topWindowId(id);
  if (next) focusWindow(next); else setActiveApp('finder');
}

function restoreWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  w.minimized = false;
  w.el.style.display = 'flex';
  var dock = document.getElementById('dock-' + id);
  if (dock) dock.classList.remove('is-minimized');
  var r = w.el.getBoundingClientRect();
  var t = dockTargetPoint(id);
  var dx = t.x - (r.left + r.width / 2), dy = t.y - (r.top + r.height / 2);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && w.el.animate) {
    w.el.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.06)', opacity: 0 },
      { transform: 'none', opacity: 1 }
    ], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  focusWindow(id);
}

function hideApp(id) { if (windows.has(id)) minimizeWindow(id); }
function quitApp(id) { if (windows.has(id)) closeWindow(id); }

function closeTopWindow() { var t = topWindowId(); if (t) closeWindow(t); }
function minimizeTopWindow() { var t = topWindowId(); if (t) minimizeWindow(t); }

function cycleWindows() {
  var list = [];
  windows.forEach(function (w) { list.push(w); });
  if (list.length < 2) return;
  list.sort(function (a, b) { return (parseInt(a.el.style.zIndex, 10) || 0) - (parseInt(b.el.style.zIndex, 10) || 0); });
  var back = list[0];
  if (back.minimized) restoreWindow(back.id); else focusWindow(back.id);
}

/* ---- js/components/window-manager/layout.js ---- */
/* Zooming, snapping and tiling. */
function workArea() {
  // Area between the menu bar and the top of the dock.
  return { x: 0, y: MENUBAR_H, w: window.innerWidth, h: window.innerHeight - MENUBAR_H - dockReserve() + 12 };
}

function setWindowRect(w, r, animate) {
  var el = w.el;
  if (animate) {
    el.classList.add('animating');
    clearTimeout(w._animT);
    w._animT = setTimeout(function () { el.classList.remove('animating'); }, 380);
  }
  el.style.left = Math.round(r.x) + 'px';
  el.style.top = Math.round(r.y) + 'px';
  el.style.width = Math.round(r.w) + 'px';
  el.style.height = Math.round(r.h) + 'px';
}

function currentRect(w) {
  return { x: parseInt(w.el.style.left, 10) || 0, y: parseInt(w.el.style.top, 10) || 0, w: w.el.offsetWidth, h: w.el.offsetHeight };
}

function toggleMaxWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  if (!w.maximized && !w.snapped) {
    w.origRect = currentRect(w);
    var a = workArea();
    setWindowRect(w, { x: a.x, y: a.y, w: a.w, h: a.h }, true);
    w.maximized = true;
    w.el.classList.add('is-max');
  } else {
    if (w.origRect) setWindowRect(w, w.origRect, true);
    w.maximized = false;
    w.snapped = false;
    w.el.classList.remove('is-max');
  }
  focusWindow(id);
}

function snapWindow(id, zone) {
  var w = windows.get(id);
  if (!w) return;
  var a = workArea();
  if (!w.maximized && !w.snapped) w.origRect = currentRect(w);
  if (zone === 'top') { setWindowRect(w, a, true); w.maximized = true; w.snapped = false; w.el.classList.add('is-max'); return; }
  var half = Math.floor(a.w / 2);
  setWindowRect(w, zone === 'left' ? { x: a.x + 6, y: a.y + 6, w: half - 9, h: a.h - 12 } : { x: a.x + half + 3, y: a.y + 6, w: half - 9, h: a.h - 12 }, true);
  w.snapped = true;
  w.maximized = false;
  w.el.classList.remove('is-max');
}

function snapZoneFor(x, y) {
  if (isMobileViewport()) return null;
  if (y <= MENUBAR_H + 4) return 'top';
  if (x <= 6) return 'left';
  if (x >= window.innerWidth - 7) return 'right';
  return null;
}

function showSnapPreview(zone) {
  var p = document.getElementById('snap-preview');
  if (!p) return;
  if (!zone) { p.classList.remove('show'); return; }
  var a = workArea(), half = Math.floor(a.w / 2), r;
  if (zone === 'top') r = { x: a.x + 6, y: a.y + 6, w: a.w - 12, h: a.h - 12 };
  else if (zone === 'left') r = { x: a.x + 6, y: a.y + 6, w: half - 9, h: a.h - 12 };
  else r = { x: a.x + half + 3, y: a.y + 6, w: half - 9, h: a.h - 12 };
  p.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;';
  p.classList.add('show');
}
function toggleMaximize() { var t = topWindowId(); if (t) toggleMaxWindow(t); }

function tileAllWindows() {
  var open = [];
  windows.forEach(function (w) { if (!w.minimized) open.push(w); });
  if (!open.length) return;
  var a = workArea();
  var cols = Math.ceil(Math.sqrt(open.length));
  var rows = Math.ceil(open.length / cols);
  var cw = Math.floor((a.w - 12) / cols), ch = Math.floor((a.h - 12) / rows);
  open.forEach(function (w, i) {
    w.maximized = false; w.snapped = false; w.el.classList.remove('is-max');
    setWindowRect(w, { x: a.x + 6 + (i % cols) * cw, y: a.y + 6 + Math.floor(i / cols) * ch, w: cw - 6, h: ch - 6 }, true);
  });
}

/* ---- js/components/window-manager/interactions.js ---- */
/* Dragging and resizing with the pointer. */
function initWindowInteractions() {
  document.addEventListener('pointerdown', function (e) {
    var winEl = e.target.closest ? e.target.closest('.window') : null;
    if (!winEl) return;
    var id = winEl.id.replace('win-', '');
    var w = windows.get(id);
    if (!w) return;
    if (winEl.classList.contains('inactive') || parseInt(winEl.style.zIndex, 10) !== zTop) focusWindow(id);
    if (isMobileViewport()) return;

    var handle = e.target.closest('.rz');
    if (handle && !w.maximized) {
      resizeState = { id: id, dir: handle.getAttribute('data-dir'), sx: e.clientX, sy: e.clientY, rect: currentRect(w) };
      document.body.classList.add('is-dragging');
      e.preventDefault();
      return;
    }
    var dragRegion = e.target.closest('.win-drag');
    if (!dragRegion || e.target.closest('button, input, textarea, select, a, [data-nodrag], .tl-group, [contenteditable]')) return;
    if (e.button !== 0) return;
    var r = currentRect(w);
    var restoreFromMax = w.maximized || w.snapped;
    dragState = { id: id, sx: e.clientX, sy: e.clientY, rect: r, moved: false, restore: restoreFromMax, zone: null };
    e.preventDefault();
  });

  document.addEventListener('pointermove', function (e) {
    if (resizeState) { doResize(e); return; }
    if (!dragState) return;
    var w = windows.get(dragState.id);
    if (!w) { dragState = null; return; }
    var dx = e.clientX - dragState.sx, dy = e.clientY - dragState.sy;
    if (!dragState.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!dragState.moved) {
      dragState.moved = true;
      document.body.classList.add('is-dragging');
      if (dragState.restore && w.origRect) {
        // Pull the window out of maximized/snapped state, keeping the cursor proportionally placed.
        var ratio = (e.clientX - dragState.rect.x) / Math.max(1, dragState.rect.w);
        var nr = { x: e.clientX - w.origRect.w * ratio, y: dragState.rect.y, w: w.origRect.w, h: w.origRect.h };
        setWindowRect(w, nr, false);
        w.maximized = false; w.snapped = false; w.el.classList.remove('is-max');
        dragState.rect = { x: nr.x, y: nr.y, w: nr.w, h: nr.h };
        dragState.sx = e.clientX; dragState.sy = e.clientY;
        dx = 0; dy = 0;
      }
    }
    var vw = window.innerWidth, vh = window.innerHeight;
    var nx = Math.max(-dragState.rect.w + 120, Math.min(dragState.rect.x + dx, vw - 120));
    var ny = Math.max(MENUBAR_H, Math.min(dragState.rect.y + dy, vh - 60));
    w.el.style.left = Math.round(nx) + 'px';
    w.el.style.top = Math.round(ny) + 'px';
    var zone = snapZoneFor(e.clientX, e.clientY);
    if (zone !== dragState.zone) { dragState.zone = zone; showSnapPreview(zone); }
  });

  var end = function () {
    if (resizeState) { resizeState = null; document.body.classList.remove('is-dragging'); return; }
    if (!dragState) return;
    var st = dragState;
    dragState = null;
    document.body.classList.remove('is-dragging');
    showSnapPreview(null);
    if (st.moved && st.zone) snapWindow(st.id, st.zone);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);

  document.addEventListener('dblclick', function (e) {
    var region = e.target.closest ? e.target.closest('.win-drag') : null;
    if (!region || e.target.closest('button, input, textarea, select, a, [data-nodrag], .tl-group')) return;
    var winEl = region.closest('.window');
    if (winEl && !isMobileViewport()) toggleMaxWindow(winEl.id.replace('win-', ''));
  });

  window.addEventListener('resize', function () {
    var a = workArea();
    windows.forEach(function (w) {
      if (w.maximized) { setWindowRect(w, a, false); return; }
      var r = currentRect(w);
      r.w = Math.min(r.w, window.innerWidth - 8);
      r.x = Math.max(-r.w + 120, Math.min(r.x, window.innerWidth - 120));
      r.y = Math.max(MENUBAR_H, Math.min(r.y, window.innerHeight - 60));
      setWindowRect(w, r, false);
    });
  });
}

/* ---- js/components/window-manager.js ---- */
// ===== WINDOW MANAGER ENGINE =====
// Single-instance windows keyed by app id. Pointer-event drag, 8-way resize, edge snapping,
// dock-directed minimize, zoom, active-app tracking.
var windows = new Map();
var zTop = 100;
var activeApp = 'finder';
var MENUBAR_H = 28;

var APPS = {
  finder:   { name: 'Finder',          icon: 'finder.png',   w: 900,  h: 580, minW: 560, minH: 380, content: function () { return getFinderContent(); },   init: function (el, o) { initFinder(el, o); },   open: function (o) { finderOpen(o); } },
  safari:   { name: 'Safari',          icon: 'safari.png',   w: 1040, h: 660, minW: 560, minH: 400, content: function () { return getSafariContent(); },   init: function (el, o) { initSafari(el, o); },   open: function (o) { safariOpen(o); } },
  messages: { name: 'Messages',        icon: 'imessage.png', w: 880,  h: 600, minW: 600, minH: 420, content: function () { return getMessagesContent(); }, init: function (el, o) { initMessages(el, o); }, open: function (o) { messagesOpen(o); } },
  mail:     { name: 'Mail',            icon: 'mail.png',     w: 700,  h: 600, minW: 500, minH: 460, content: function () { return getMailContent(); },     init: function (el, o) { initMail(el, o); },     open: function (o) { mailOpen(o); } },
  notes:    { name: 'Notes',           icon: 'notes.png',    w: 940,  h: 640, minW: 600, minH: 400, content: function () { return getNotesContent(); },    init: function (el, o) { initNotes(el, o); },    open: function (o) { notesOpen(o); } },
  books:    { name: 'Books',           icon: 'learning.png', w: 940,  h: 640, minW: 600, minH: 400, content: function () { return getBooksContent(); },    init: function (el, o) { initBooks(el, o); },    open: function (o) { booksOpen(o); } },
  terminal: { name: 'Terminal',        icon: 'terminal.png', w: 740,  h: 480, minW: 420, minH: 240, content: function () { return getTerminalContent(); }, init: function (el, o) { initTerminal(el, o); }, open: function (o) { terminalOpen(o); } },
  settings: { name: 'System Settings', icon: 'setings.png',  w: 840,  h: 600, minW: 640, minH: 420, content: function () { return getSettingsContent(); }, init: function (el, o) { initSettings(el, o); }, open: function (o) { settingsOpen(o); } }
};
// Back-compat alias used by older call sites.
APPS.textedit = APPS.notes;

function isMobileViewport() { return window.innerWidth <= 768; }
function dockReserve() { return isMobileViewport() ? 84 : 104; }

/* ---------- Pointer interactions (drag / resize) — global, registered once ---------- */
var dragState = null;
var resizeState = null;

function doResize(e) {
  var s = resizeState;
  var w = windows.get(s.id);
  if (!w) { resizeState = null; return; }
  var app = APPS[s.id] || {};
  var minW = app.minW || 420, minH = app.minH || 300;
  var dx = e.clientX - s.sx, dy = e.clientY - s.sy;
  var r = { x: s.rect.x, y: s.rect.y, w: s.rect.w, h: s.rect.h };
  if (s.dir.indexOf('e') > -1) r.w = Math.max(minW, s.rect.w + dx);
  if (s.dir.indexOf('s') > -1) r.h = Math.max(minH, s.rect.h + dy);
  if (s.dir.indexOf('w') > -1) { r.w = Math.max(minW, s.rect.w - dx); r.x = s.rect.x + (s.rect.w - r.w); }
  if (s.dir.indexOf('n') > -1) {
    r.h = Math.max(minH, s.rect.h - dy);
    r.y = s.rect.y + (s.rect.h - r.h);
    if (r.y < MENUBAR_H) { r.h -= (MENUBAR_H - r.y); r.y = MENUBAR_H; }
  }
  setWindowRect(w, r, false);
  w.snapped = false;
}

/* ---- js/components/desktop/icons.js ---- */
/* Desktop icons, widgets and the context menu. */
function folderSVG(c1, c2) {
  var id = 'f' + Math.random().toString(36).slice(2, 7);
  return '<svg viewBox="0 0 64 52" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="M3 7a5 5 0 015-5h13.2a5 5 0 013.8 1.8L28 7h28a5 5 0 015 5v32a5 5 0 01-5 5H8a5 5 0 01-5-5V7z" fill="' + c2 + '" opacity=".9"/>' +
    '<rect x="2" y="12" width="60" height="38" rx="5" fill="url(#' + id + 'a)"/><rect x="2" y="12" width="60" height="14" rx="5" fill="url(#' + id + 'b)"/></svg>';
}
function pdfSVG() {
  return '<svg viewBox="0 0 48 60" width="100%" height="100%" aria-hidden="true"><path d="M6 4a4 4 0 014-4h20l14 14v42a4 4 0 01-4 4H10a4 4 0 01-4-4V4z" fill="#fff"/><path d="M30 0l14 14H34a4 4 0 01-4-4V0z" fill="#d8dce6"/><rect x="6" y="36" width="38" height="14" rx="3" fill="#FF453A"/><text x="25" y="46.6" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-weight="700" font-size="9" fill="#fff">PDF</text></svg>';
}

var DESKTOP_ICONS = [
  { id: 'di-projects', label: 'Projects', art: function () { return folderSVG('#8AD2FF', '#3C9CF5'); }, run: "openOrFocusWindow('finder',{loc:'projects'})" },
  { id: 'di-labs', label: 'Playgrounds', art: function () { return folderSVG('#C9A6FF', '#8B5CF6'); }, run: "openOrFocusWindow('finder',{loc:'playgrounds'})" },
  { id: 'di-resume', label: 'Resume.pdf', art: pdfSVG, run: "handleAction('resume')", pdf: true }
];

function renderDesktopIcons() {
  var host = document.getElementById('desktop-icons');
  if (!host) return;
  host.innerHTML = DESKTOP_ICONS.map(function (d) {
    return '<div class="di-item" id="' + d.id + '" tabindex="0" role="button" aria-label="' + d.label + '" onclick="selectDesktopIcon(this);if(window.matchMedia(\'(pointer: coarse)\').matches){' + d.run + '}" ondblclick="' + d.run + '" onkeydown="if(event.key===\'Enter\'){' + d.run + '}">' +
      '<div class="di-icon' + (d.pdf ? ' pdf' : '') + '">' + d.art() + '</div><div class="di-label">' + d.label + '</div></div>';
  }).join('');
}

function selectDesktopIcon(el) {
  document.querySelectorAll('.di-item').forEach(function (d) { d.classList.remove('selected'); });
  el.classList.add('selected');
}
function deselectAllDesktopIcons() { document.querySelectorAll('.di-item.selected').forEach(function (d) { d.classList.remove('selected'); }); }

/* ---------- Widgets ---------- */
function renderWidgets() {
  var host = document.getElementById('widgets');
  if (!host) return;
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
  var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  var monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m];
  var cells = '';
  ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(function (d) { cells += '<i class="dow">' + d + '</i>'; });
  for (var b = 0; b < first; b++) cells += '<i></i>';
  for (var d = 1; d <= days; d++) cells += '<i class="' + (d === today ? 'today' : '') + '">' + d + '</i>';
  var cur = EXPERIENCE[0];
  host.innerHTML =
    '<div class="widget w-cal"><div class="w-cal-h"><b>' + monthName.toUpperCase() + '</b><span>' + y + '</span></div><div class="w-cal-g">' + cells + '</div></div>' +
    '<button class="widget w-me" onclick="openOrFocusWindow(\'notes\',{note:\'about\'})"><img src="' + PERSON.avatar + '" alt=""><span class="w-me-t"><i class="live"></i><em>Currently</em><b>' + PERSON.name + '</b><small>' + 'CTSO' + ' · ' + cur.company + '</small></span></button>';
}

/* ---------- Context menu ---------- */
function showContextMenu(e) {
  e.preventDefault();
  closeAllMenus();
  var cm = document.getElementById('context-menu');
  if (!cm) return;
  cm.classList.add('open');
  var w = cm.offsetWidth || 230, h = cm.offsetHeight || 220;
  cm.style.left = Math.max(6, Math.min(e.clientX, window.innerWidth - w - 6)) + 'px';
  cm.style.top = Math.max(32, Math.min(e.clientY, window.innerHeight - h - 6)) + 'px';
}
function contextMenuClose() { var cm = document.getElementById('context-menu'); if (cm) cm.classList.remove('open'); }

/* ---- js/components/desktop/power.js ---- */
/* Lock, sleep and restart. */
/* ---------- Lock / login ---------- */
var afterUnlock = null;

function openLockScreen(cb) {
  var ls = document.getElementById('lock-screen');
  if (!ls) return;
  closeControlCenter(); closeSpotlight(); closeAllMenus(); contextMenuClose();
  afterUnlock = typeof cb === 'function' ? cb : null;
  ls.classList.remove('leaving');
  ls.classList.add('open');
  document.getElementById('lock-pass').classList.remove('typed');
  document.getElementById('lock-dots').innerHTML = '';
  updateClock();
  setTimeout(function () { var b = document.getElementById('lock-enter'); if (b) b.focus({ preventScroll: true }); }, 60);
}

function closeLockScreen() {
  var ls = document.getElementById('lock-screen');
  if (!ls || !ls.classList.contains('open') || ls.classList.contains('leaving')) return;
  var pass = document.getElementById('lock-pass'), dots = document.getElementById('lock-dots');
  pass.classList.add('typed');
  var n = 0;
  var t = setInterval(function () {
    dots.insertAdjacentHTML('beforeend', '<i></i>');
    if (++n >= 8) {
      clearInterval(t);
      ls.classList.add('leaving');
      setTimeout(function () {
        ls.classList.remove('open', 'leaving');
        unlocked = true;
        try { sessionStorage.setItem('jb-os-unlocked', '1'); } catch (e) { /* storage blocked */ }
        var cb = afterUnlock; afterUnlock = null;
        if (cb) cb();
      }, 520);
    }
  }, 38);
}

/* ---------- Sleep / restart / shut down ---------- */
function sleepScreen() {
  var p = document.getElementById('power-screen');
  p.className = 'sleep';
  p.innerHTML = '';
  var wake = function () { p.className = ''; p.removeEventListener('pointerdown', wake); document.removeEventListener('keydown', wake); openLockScreen(); };
  setTimeout(function () { p.addEventListener('pointerdown', wake); document.addEventListener('keydown', wake); }, 400);
}

function shutdownSystem() {
  var p = document.getElementById('power-screen');
  p.className = 'off';
  p.innerHTML = '<button class="power-btn" aria-label="Power on" onclick="powerOn()"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1011.2 0"/></svg></button><div class="power-hint">Click to power on</div>';
  windows.forEach(function (w) { closeWindow(w.id); });
  unlocked = false;
  try { sessionStorage.removeItem('jb-os-unlocked'); } catch (e) { /* ignore */ }
}
function powerOn() { var p = document.getElementById('power-screen'); p.className = ''; p.innerHTML = ''; runBoot(false); }
function restartSystem() { shutdownSystem(); setTimeout(powerOn, 900); }

/* ---------- Welcome sequence once unlocked ---------- */
function welcome() {
  document.body.classList.add('desktop-ready');
  showNotification('assets/images/macOS/portfolio.svg', 'Portfolio', 'Hi, I’m ' + PERSON.name, matchMedia('(hover: none)').matches ? 'Tap an app in the Dock to explore.' : 'Explore the apps in the Dock — or press ⌘K to search.');
  setTimeout(function () { if (!windows.size) openOrFocusWindow('notes', { note: 'about' }); }, 700);
}

/* ---- js/components/desktop.js ---- */
// ===== DESKTOP: icons, widgets, context menu, login / sleep / power, shortcuts =====
var unlocked = false;

/* ---------- Keyboard shortcuts overlay ---------- */
var SHORTCUTS = [
  ['Spotlight search', '⌘ K  ·  /'], ['Close window', '⌘ W'], ['Minimize window', '⌘ M'], ['Quit app', '⌘ Q'], ['Hide app', '⌘ H'],
  ['Cycle windows', '⌘ `'], ['New Finder window', '⌘ N'], ['New Safari tab', '⌘ T'], ['Settings', '⌘ ,'], ['Lock screen', '⌃ ⌘ Q'], ['Quick Look (Finder)', 'Space'], ['Snap window', 'Drag to an edge']
];
function showShortcuts() {
  var h = document.getElementById('shortcuts');
  if (!h) return;
  h.innerHTML = '<div class="sc-backdrop" onclick="closeShortcuts()"></div><div class="sc-panel" role="dialog" aria-label="Keyboard Shortcuts"><h2>Keyboard Shortcuts</h2><dl>' +
    SHORTCUTS.map(function (s) { return '<dt>' + s[0] + '</dt><dd>' + s[1].split(/\s+/).map(function (k) { return k === '·' ? '<span>or</span>' : '<kbd>' + k + '</kbd>'; }).join('') + '</dd>'; }).join('') +
    '</dl><button class="btn btn-primary" onclick="closeShortcuts()">Done</button></div>';
  h.classList.add('open');
}
function closeShortcuts() { var h = document.getElementById('shortcuts'); if (h) { h.classList.remove('open'); h.innerHTML = ''; } }

/* ---------- Global wiring ---------- */
function initDesktop() {
  renderDesktopIcons();
  renderWidgets();
  initWindowInteractions();

  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t.closest && t.closest('input, textarea, [contenteditable]')) return; // keep native menu for text fields
    e.preventDefault();
    if (t.closest('.window') || t.closest('#dock') || t.closest('#menubar') || t.closest('#spotlight') || t.closest('#lock-screen')) return;
    showContextMenu(e);
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest('.mb-item') && !t.closest('.dropdown') && !t.closest('[data-pop]') && !t.closest('#status-pop')) closeAllMenus();
    if (ccOpen && !t.closest('#control-center') && !t.closest('#mb-cc')) closeControlCenter();
    if (!t.closest('#desktop-icons') && !t.closest('.dock-item')) deselectAllDesktopIcons();
    if (!t.closest('#context-menu')) contextMenuClose();
    if (t.id === 'wallpaper' || t.id === 'desktop-layer' || t.id === 'desktop' || t.id === 'widgets' || t.id === 'desktop-icons') {
      windows.forEach(function (w) { w.el.classList.add('inactive'); });
      setActiveApp('finder');
    }
  });

  document.addEventListener('keydown', function (e) {
    var key = e.key, mod = e.metaKey || e.ctrlKey;
    var typing = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || (e.target && e.target.isContentEditable);

    var ls = document.getElementById('lock-screen');
    if (ls && ls.classList.contains('open')) {
      if (key === 'Enter' || key === ' ' || key.length === 1) { e.preventDefault(); closeLockScreen(); }
      return;
    }
    if (key === 'Escape') {
      if (document.getElementById('quicklook').classList.contains('open')) closeQuickLook();
      else if (document.getElementById('shortcuts').classList.contains('open')) closeShortcuts();
      else if (spotlightOpen) closeSpotlight();
      else if (ccOpen) closeControlCenter();
      else { closeAllMenus(); contextMenuClose(); }
      return;
    }
    var ql = document.getElementById('quicklook');
    if (ql && ql.classList.contains('open')) {
      if (key === 'ArrowRight') qlStep(1); else if (key === 'ArrowLeft') qlStep(-1); else if (key === ' ') { e.preventDefault(); closeQuickLook(); }
      return;
    }
    if ((mod && (key === 'k' || key === 'K' || e.code === 'Space')) || (key === '/' && !typing && !mod)) { e.preventDefault(); spotlightOpen ? closeSpotlight() : openSpotlight(); return; }
    if (e.ctrlKey && e.metaKey && key.toLowerCase() === 'q') { e.preventDefault(); openLockScreen(); return; }
    if (!mod || typing && !['w', 'm', ','].includes(key)) return;
    var k = key.toLowerCase();
    if (k === 'w') { e.preventDefault(); closeTopWindow(); }
    else if (k === 'm') { e.preventDefault(); minimizeTopWindow(); }
    else if (k === 'n') { e.preventDefault(); openOrFocusWindow('finder'); }
    else if (k === 't') { e.preventDefault(); openOrFocusWindow('safari', { newTab: true }); }
    else if (k === ',') { e.preventDefault(); openOrFocusWindow('settings'); }
    else if (k === 'h') { e.preventDefault(); hideApp(activeApp); }
    else if (k === 'q') { e.preventDefault(); quitApp(activeApp); }
    else if (k === '`') { e.preventDefault(); cycleWindows(); }
  });
}

/* ---- js/app.js ---- */
// ===== APPLICATION ENTRYPOINT: boot → login → desktop =====
// Query params: ?skip=1 jumps straight to the desktop · ?app=finder|safari|notes|messages|mail|books|terminal|settings opens an app.
function runBoot(allowQuick) {
  var boot = document.getElementById('boot');
  if (!boot) return;
  var params = new URLSearchParams(window.location.search);
  var skip = params.get('skip') === '1';
  var quick = skip || (allowQuick !== false && unlocked);
  boot.style.display = 'flex';
  boot.classList.remove('fade-out', 'run');
  void boot.offsetWidth;
  if (!quick) boot.classList.add('run');

  var finish = function () {
    boot.style.display = 'none';
    if (unlocked) { welcome(); handleDeepLink(); }
    else openLockScreen(function () { welcome(); handleDeepLink(); });
  };
  setTimeout(function () {
    boot.classList.add('fade-out');
    setTimeout(finish, quick ? 120 : 600);
  }, quick ? 80 : 2300);
}

function handleDeepLink() {
  var app = new URLSearchParams(window.location.search).get('app');
  if (app && APPS[app]) setTimeout(function () { openOrFocusWindow(app); }, 400);
}

document.addEventListener('DOMContentLoaded', function () {
  var skip = new URLSearchParams(window.location.search).get('skip') === '1';
  try { unlocked = skip || sessionStorage.getItem('jb-os-unlocked') === '1'; } catch (e) { unlocked = skip; }

  initPrefs();
  // Optional overrides (handy for sharing/QA; not saved on their own): ?theme=light|dark  ?wp=aurora|dune|horizon|graphite|portrait
  var qp = new URLSearchParams(window.location.search);
  if (/^(light|dark)$/.test(qp.get('theme') || '')) { prefs.theme = qp.get('theme'); applyTheme(); }
  if (WALLPAPERS.some(function (w) { return w.id === qp.get('wp'); })) { prefs.wallpaper = qp.get('wp'); applyWallpaper(); }
  updateClock();
  setInterval(updateClock, 1000);
  initMenuBar();
  initDock();
  initControlCenter();
  initDesktop();
  if (!skip) JB.smallScreen.notice('This desktop');
  runBoot();
});
