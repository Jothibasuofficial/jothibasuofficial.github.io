/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/core/catalog-view.js ---- */
/**
 * CatalogView: pure state -> result mapping for the catalogue grid.
 * Holds no DOM; the UI layer renders whatever `compute()` returns. This keeps
 * filtering, sorting, counts and URL sync deterministic and unit-tested.
 */
JB.module('home.CatalogView', (JB) => {
  const { Catalog } = JB.require('catalog');
  const SORTS = {
    featured: null, // catalogue order is the curated order
    az: (a, b) => a.name.localeCompare(b.name),
    status: (a, b) => (a.status === 'live' ? 0 : 1) - (b.status === 'live' ? 0 : 1) || a.name.localeCompare(b.name),
  };

  class CatalogView {
    constructor(entries, state) {
      this.entries = entries.slice();
      this.state = Object.assign({ category: 'All', query: '', sort: 'featured' }, state);
    }

    set(patch) {
      const next = Object.assign({}, this.state, patch);
      if (!SORTS.hasOwnProperty(next.sort)) next.sort = 'featured';
      const changed = Object.keys(next).some((k) => next[k] !== this.state[k]);
      this.state = next;
      return changed;
    }

    /** Ordered entries that pass the current filters. */
    compute() {
      const { category, query, sort } = this.state;
      const list = this.entries.filter((e) => Catalog.matches(e, query, category));
      return SORTS[sort] ? list.sort(SORTS[sort]) : list;
    }

    /** Human summary for the live region, e.g. "3 playgrounds in AI & ML matching “token”". */
    summary(n) {
      const { category, query } = this.state;
      return n + (n === 1 ? ' playground' : ' playgrounds') + (category !== 'All' ? ' in ' + category : '') + (query.trim() ? ' matching “' + query.trim() + '”' : '');
    }

    /** Serialise to / from a URL query string so filtered views are shareable. */
    toQuery() {
      const p = new URLSearchParams();
      if (this.state.category !== 'All') p.set('topic', this.state.category);
      if (this.state.query.trim()) p.set('q', this.state.query.trim());
      if (this.state.sort !== 'featured') p.set('sort', this.state.sort);
      const s = p.toString();
      return s ? '?' + s : '';
    }

    static fromQuery(search, categories) {
      const p = new URLSearchParams(search || '');
      const topic = p.get('topic');
      return {
        category: topic && (!categories || categories.includes(topic)) ? topic : 'All',
        query: p.get('q') || '',
        sort: SORTS.hasOwnProperty(p.get('sort')) ? p.get('sort') : 'featured',
      };
    }
  }
  CatalogView.SORTS = Object.keys(SORTS);
  return CatalogView;
});

/* ---- js/core/fuzzy.js ---- */
/**
 * Fuzzy: subsequence matcher for the command palette ("evlp" finds "Event loop").
 * Scores reward consecutive characters and word starts; returns matched indices
 * so the UI can highlight them.
 */
JB.module('home.fuzzy', () => {
  /** @returns {{score:number, hits:number[]}|null} */
  function match(query, text) {
    const q = String(query || '').toLowerCase().replace(/\s+/g, '');
    const t = String(text || '');
    const lower = t.toLowerCase();
    if (!q) return { score: 0, hits: [] };
    let score = 0, ti = 0, prev = -2;
    const hits = [];
    for (let qi = 0; qi < q.length; qi++) {
      const idx = lower.indexOf(q[qi], ti);
      if (idx < 0) return null;
      let s = 1;
      if (idx === prev + 1) s += 3;                          // consecutive
      if (idx === 0 || /[\s\-_/&.]/.test(t[idx - 1])) s += 4; // word start
      if (t[idx] !== lower[idx] && t[idx] === q[qi].toUpperCase()) s += 1; // camel hump
      score += s - Math.min(3, (idx - ti) * 0.15);           // gap penalty
      hits.push(idx); prev = idx; ti = idx + 1;
    }
    if (lower.startsWith(q)) score += 6;
    if (lower.includes(q)) score += 4;
    return { score, hits };
  }

  /** Rank items by best field match; `fields(item)` returns [primary, ...secondary] strings. */
  function rank(items, query, fields) {
    if (!String(query || '').trim()) return items.map((item) => ({ item, score: 0, hits: [] }));
    return items.map((item) => {
      const fs = fields(item);
      let best = null;
      fs.forEach((f, i) => { const m = match(query, f); if (m && (!best || m.score * (i ? 0.6 : 1) > best.score)) best = { score: m.score * (i ? 0.6 : 1), hits: i ? [] : m.hits }; });
      return best ? { item, score: best.score, hits: best.hits } : null;
    }).filter(Boolean).sort((a, b) => b.score - a.score);
  }

  /** Wrap matched indices in <mark>, escaping everything. */
  function highlight(text, hits, esc) {
    const set = new Set(hits);
    return Array.from(String(text)).map((c, i) => (set.has(i) ? '<mark>' + esc(c) + '</mark>' : esc(c))).join('');
  }

  return { match, rank, highlight };
});

/* ---- js/core/course-progress.js ---- */
/**
 * courseProgress: how far a visitor is in a course. Pure; the lesson list comes
 * from the card (written there by tools/build.mjs from the course's lessons.js)
 * and the finished lesson ids from the course's own localStorage entry.
 *   levels: [{ name, lessons: [[id, title], …] }, …]
 */
JB.module('home.courseProgress', () => {
  /** Storage namespace a course writes to (see each course's main.js). */
  const storeKey = (id) => 'jb.' + id + '.course';

  function courseProgress(levels, finished) {
    const done = new Set(Array.isArray(finished) ? finished : []);
    const parts = levels.map((lv) => ({ name: lv.name, total: lv.lessons.length, done: lv.lessons.filter(([id]) => done.has(id)).length }));
    const sum = (k) => parts.reduce((a, p) => a + p[k], 0);
    const open = levels.flatMap((lv) => lv.lessons).find(([id]) => !done.has(id));
    const n = sum('done'), total = sum('total');
    return { levels: parts, done: n, total, next: open ? { id: open[0], title: open[1] } : null, state: !n ? 'new' : open ? 'started' : 'finished' };
  }
  courseProgress.storeKey = storeKey;
  return courseProgress;
});

/* ---- js/core/hood-sim.js ---- */
/**
 * HoodSim: the tiny playground under the hood. One tick is read from the data (layer 2), worked on by the
 * engine (1) and drawn on the screen (0). Pure state: step(dt) moves time on, the view reads the rest.
 */
JB.module('home.HoodSim', () => {
  const DATA = [0.35, 0.8, 0.5, 0.95, 0.2, 0.65];
  const KEEP = 8; // values the screen can show

  class HoodSim {
    constructor() { this.row = 0; this.phase = 0; this.turn = 0; this.shown = [0.5, 0.3, 0.6, 0.4, 0.7, 0.45, 0.6, 0.35]; }

    /** Which layer has the tick now: 2 data, 1 engine, 0 screen. */
    get layer() { return 2 - Math.min(2, Math.floor(this.phase * 3)); }
    /** How far the tick has risen: 0 at the data, 1 at the screen. It rests at each layer before it moves on. */
    get height() { const p = Math.min(1, this.phase * 1.5), a = p * 2, i = Math.min(1, Math.floor(a)), f = Math.min(1, a - i); return (i + f * f * (3 - 2 * f)) / 2; }
    /** How much of the newest value is drawn, 0 to 1. */
    get drawn() { return Math.max(0, Math.min(1, this.phase * 3 - 2)); }
    get value() { return DATA[this.row]; }

    step(dt) {
      this.phase += dt;
      if (this.layer === 1) this.turn += dt * 540;
      while (this.phase >= 1) { this.phase -= 1; this.shown = this.shown.concat(this.value).slice(-KEEP); this.row = (this.row + 1) % DATA.length; }
      return this;
    }
  }
  HoodSim.DATA = DATA; HoodSim.KEEP = KEEP;
  return HoodSim;
});

/* ---- js/ui/card-grid.js ---- */
/**
 * CardGrid: shows / hides / re-orders the server-rendered cards with FLIP
 * layout animation, so filtering feels physical instead of jumping.
 * Also adds roving arrow-key focus and "Visited" marks.
 */
JB.module('home.CardGrid', (JB) => {
  const Component = JB.require('core.Component');

  class CardGrid extends Component {
    static defaults = { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' };

    init() {
      this.items = new Map(Array.from(this.el.children).map((li) => [li.dataset.id, li]));
      this.listen(this.el, 'keydown', (e) => this.onKey(e));
    }

    /** Show exactly `ids`, in that order, animating moves (FLIP) and entries. */
    show(ids) {
      const reduce = JB.dom.prefersReducedMotion();
      const before = new Map();
      this.items.forEach((li, id) => { if (!li.hidden) before.set(id, li.getBoundingClientRect()); });

      const want = new Set(ids);
      this.items.forEach((li, id) => { li.hidden = !want.has(id); });
      ids.forEach((id) => { const li = this.items.get(id); if (li) this.el.appendChild(li); });
      if (reduce || typeof Element.prototype.animate !== 'function') return;

      ids.forEach((id, i) => {
        const li = this.items.get(id);
        if (!li) return;
        const now = li.getBoundingClientRect();
        const was = before.get(id);
        if (was) {
          const dx = was.left - now.left, dy = was.top - now.top;
          if (!dx && !dy) return;
          li.classList.add('is-in'); // a card that moves must not wait on scroll-reveal
          li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: this.opts.duration, easing: this.opts.easing });
        } else {
          li.classList.add('is-in');
          li.animate([{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: this.opts.duration, easing: this.opts.easing, delay: Math.min(i * 35, 280), fill: 'backwards' });
        }
      });
    }

    markVisited(visitedIds) {
      this.items.forEach((li, id) => {
        if (!visitedIds.includes(id) || li.querySelector('.pg-visited')) return;
        const badges = li.querySelector('.pg-badges');
        if (badges) badges.insertAdjacentHTML('beforeend', '<span class="jb-badge accent pg-visited" title="You opened this before"><i class="fa-solid fa-check" aria-hidden="true"></i> Visited</span>');
      });
    }

    /** Briefly spotlight a card (used by "Surprise me"). */
    pulse(id) {
      const li = this.items.get(id);
      if (!li) return null;
      const card = li.querySelector('.pg-card');
      JB.dom.replay(card, 'pg-pulse');
      return card;
    }

    visibleCards() { return Array.from(this.el.children).filter((li) => !li.hidden).map((li) => li.querySelector('.pg-card')); }

    /** Arrow keys move focus between cards, respecting the visual grid columns. */
    onKey(e) {
      if (!/^Arrow(Left|Right|Up|Down)$|^Home$|^End$/.test(e.key)) return;
      const cards = this.visibleCards().filter((c) => c.tagName === 'A');
      const i = cards.indexOf(document.activeElement);
      if (i < 0) return;
      const cols = Math.max(1, Math.round(this.el.clientWidth / cards[0].getBoundingClientRect().width));
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
      const target = e.key === 'Home' ? 0 : e.key === 'End' ? cards.length - 1 : Math.min(cards.length - 1, Math.max(0, i + step));
      e.preventDefault();
      cards[target].focus();
    }
  }
  return CardGrid;
});

/* ---- js/ui/course-cards.js ---- */
/**
 * CourseCards: keeps the course cards in step with the visitor's progress: the
 * bar, the line under it, the button and where the card leads. The cards are
 * complete without it; new visitors see them exactly as the build wrote them.
 */
JB.module('home.CourseCards', (JB) => {
  const Component = JB.require('core.Component');
  const Store = JB.require('core.Store');
  const progressOf = JB.require('home.courseProgress');

  class CourseCards extends Component {
    init() {
      this.cards = JB.dom.qsa('[data-course]', this.el).map((bar) => {
        const card = bar.closest('.pg-card');
        return { id: bar.closest('.pg-item').dataset.id, levels: JSON.parse(bar.dataset.course), bar, card, path: card.getAttribute('href'), cta: card.querySelector('.pg-cta'), first: { line: bar.querySelector('small').textContent, cta: card.querySelector('.pg-cta').innerHTML } };
      });
      this.refresh();
      // Coming back with the browser's Back button, or finishing a lesson in another tab.
      this.listen(window, 'pageshow', (e) => { if (e.persisted) this.refresh(); });
      this.listen(window, 'storage', () => this.refresh());
    }

    /** { state, done, total, next, href } for one course, or null if `id` is not a course. */
    of(id) {
      const c = this.cards.find((x) => x.id === id);
      if (!c) return null;
      const p = progressOf(c.levels, new Store(progressOf.storeKey(id)).get('done', []));
      return Object.assign(p, { href: p.state === 'started' ? c.path + '#' + p.next.id : c.path });
    }

    refresh() {
      const esc = JB.dom.esc;
      this.cards.forEach((c) => {
        const p = this.of(c.id);
        c.card.href = p.href;
        c.bar.dataset.state = p.state;
        c.bar.querySelectorAll('i').forEach((seg, i) => seg.style.setProperty('--v', (p.levels[i].done / p.levels[i].total) * 100 + '%'));
        const line = c.bar.querySelector('small'), arrow = ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
        if (p.state === 'new') { line.textContent = c.first.line; c.cta.innerHTML = c.first.cta; return; }
        if (p.state === 'finished') {
          line.textContent = 'All ' + p.total + ' lessons done';
          c.cta.innerHTML = 'Go over it again' + arrow;
          return;
        }
        line.innerHTML = '<b>' + p.done + ' of ' + p.total + '</b> lessons done. Next: ' + esc(p.next.title);
        c.cta.innerHTML = 'Continue the course' + arrow;
      });
      this.emit('change');
    }
  }
  return CourseCards;
});

/* ---- js/ui/command-palette/list.js ---- */
/** The results and moving through them. */
JB.module('home.parts.CommandPaletteList', (JB) => {
  const Component = JB.require('core.Component');
  const fuzzy = JB.require('home.fuzzy');
  const { esc } = JB.require('dom');

  class CommandPaletteList extends Component {
    render() {
      const cmds = this.opts.commands();
      this.results = fuzzy.rank(cmds, this.input.value, (c) => [c.title, c.sub || '', (c.keywords || '')]);
      if (!this.results.length) { this.list.innerHTML = '<li class="cp-empty">No matches. Try “memory” or “network”.</li>'; return; }
      let group = null;
      this.list.innerHTML = this.results.map((r, i) => {
        const c = r.item;
        const head = c.group !== group ? (group = c.group, '<li class="cp-group" role="presentation">' + esc(c.group) + '</li>') : '';
        return head + '<li role="option" id="cp-o' + i + '" data-i="' + i + '" style="--c:' + esc(c.color || 'var(--jb-accent)') + '">' +
          '<span class="cp-ic"><i class="fa-solid ' + esc(c.icon) + '" aria-hidden="true"></i></span>' +
          '<span class="cp-t"><b>' + fuzzy.highlight(c.title, r.hits, esc) + '</b>' + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</span>' +
          '<i class="fa-solid fa-arrow-turn-down cp-go" aria-hidden="true"></i></li>';
      }).join('');
      this.paintActive();
    }

    paintActive() {
      this.list.querySelectorAll('li[data-i]').forEach((li) => li.setAttribute('aria-selected', String(+li.dataset.i === this.active)));
      const cur = this.list.querySelector('#cp-o' + this.active);
      if (cur) { this.input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); }
    }

    onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = this.results.length;
        if (!n) return;
        this.active = (this.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
        this.paintActive();
      } else if (e.key === 'Enter') { e.preventDefault(); this.run(this.active); }
      else if (e.key === 'Tab') { e.preventDefault(); this.input.focus(); }
    }

    run(i) {
      const r = this.results[i];
      if (!r) return;
      this.close();
      r.item.run();
    }
  }

  return CommandPaletteList;
});

/* ---- js/ui/command-palette.js ---- */
/**
 * CommandPalette: ⌘K / Ctrl+K quick switcher across playgrounds and actions.
 * Fuzzy-ranked, fully keyboard driven, focus-trapped, and closes on Esc / backdrop.
 */
JB.module('home.CommandPalette', (JB) => {
  const CommandPaletteList = JB.require('home.parts.CommandPaletteList');

  class CommandPalette extends CommandPaletteList {
    /** @param {{commands: Array<{id,title,sub,icon,color,run}>}} opts */
    init() {
      this.isOpen = false;
      this.active = 0;
      this.results = [];
    }

    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      this.lastFocus = document.activeElement;
      const d = document.createElement('div');
      d.className = 'jb-dialog cp';
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      d.setAttribute('aria-label', 'Jump to a playground');
      d.innerHTML = '<div class="jb-dialog-box cp-box">' +
        '<label class="cp-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span class="jb-sr">Search</span>' +
        '<input type="text" role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list" placeholder="Jump to a playground or action…" autocomplete="off" spellcheck="false"><kbd class="jb-kbd">Esc</kbd></label>' +
        '<ul class="cp-list" id="cp-list" role="listbox"></ul>' +
        '<div class="cp-foot"><span><kbd class="jb-kbd">↑</kbd><kbd class="jb-kbd">↓</kbd> navigate</span><span><kbd class="jb-kbd">↵</kbd> open</span></div></div>';
      document.body.appendChild(d);
      this.dialog = d;
      this.input = d.querySelector('input');
      this.list = d.querySelector('.cp-list');
      this.offs = [
        JB.dom.on(this.input, 'input', () => { this.active = 0; this.render(); }),
        JB.dom.on(d, 'keydown', (e) => this.onKey(e)),
        JB.dom.on(d, 'click', (e) => { if (e.target === d) this.close(); }),
        JB.dom.on(this.list, 'click', 'li[data-i]', (e, li) => this.run(+li.dataset.i)),
        JB.dom.on(this.list, 'pointermove', 'li[data-i]', (e, li) => { if (this.active !== +li.dataset.i) { this.active = +li.dataset.i; this.paintActive(); } }),
      ];
      this.render();
      requestAnimationFrame(() => { d.classList.add('open'); this.input.focus(); });
      this.emit('open');
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.offs.forEach((off) => off());
      const d = this.dialog;
      d.classList.remove('open');
      setTimeout(() => d.remove(), 250);
      if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
      this.emit('close');
    }

    toggle() { this.isOpen ? this.close() : this.open(); }
  }
  return CommandPalette;
});

/* ---- js/ui/continue-strip.js ---- */
/**
 * ContinueStrip: "Pick up where you left off": the visitor's recent playgrounds.
 * Courses show lesson progress and lead to the next lesson. Renders nothing for first-time visitors.
 */
JB.module('home.ContinueStrip', (JB) => {
  const Component = JB.require('core.Component');
  const { esc } = JB.require('dom');

  const ago = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return 'just now';
    const m = Math.round(s / 60); if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
    const d = Math.round(h / 24); return d === 1 ? 'yesterday' : d + ' days ago';
  };

  class ContinueStrip extends Component {
    static ago = ago;

    init() { this.render(); this.listen(this.el, 'click', '[data-forget]', () => { this.opts.visits.clear(); this.render(); this.emit('cleared'); }); }

    render() {
      const { catalog, visits, courses } = this.opts;
      const items = visits.recent(4).map((v) => Object.assign({ at: v.at }, catalog.byId(v.id))).filter((e) => e.id && e.status === 'live');
      this.el.hidden = !items.length;
      if (!items.length) { this.el.innerHTML = ''; return; }
      const now = Date.now();
      const course = (e) => { const p = courses && courses.of(e.id); return p && p.state !== 'new' ? p : null; };
      const detail = (e) => { const p = course(e); return p ? (p.state === 'finished' ? 'All lessons done' : p.done + ' of ' + p.total + ' lessons') : ago(now - e.at); };
      this.el.innerHTML = '<div class="home-continue-in"><span class="home-continue-label"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Continue</span>' +
        items.map((e, i) => '<a class="home-continue-item" href="' + esc(course(e) ? course(e).href : e.path) + '" style="--c:' + esc(e.color) + ';--d:' + (i * 60) + 'ms" data-magnetic="0.12"><span class="pg-ic sm"><i class="fa-solid ' + esc(e.icon) + '" aria-hidden="true"></i></span><span><b>' + esc(e.name) + '</b><small>' + detail(e) + '</small></span></a>').join('') +
        '<button type="button" class="jb-btn ghost sm" data-forget><i class="fa-solid fa-eraser" aria-hidden="true"></i> Clear</button></div>';
      JB.motion.refresh(this.el);
    }
  }
  return ContinueStrip;
});

/* ---- js/ui/lab-bench/diagrams.js ---- */
/** The sketches that drift behind the headline. */
JB.module('home.parts.LabBenchDiagrams', () => {
  const TAU = Math.PI * 2;

  const line = (c, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const tint = (c, alpha, paint) => { const a = c.globalAlpha; c.globalAlpha = a * alpha; paint(); c.globalAlpha = a; };

  /* Each diagram draws around (0, 0) in a box of roughly 100 x 80. */
  const DIAGRAMS = {
    'event loop'(c, t) {
      ring(c, 0, -10, 28);
      const a = t * 0.9, x = Math.cos(a) * 28, y = -10 + Math.sin(a) * 28;
      dot(c, x, y, 3.5);
      c.lineWidth = 2.5; c.beginPath(); c.arc(0, -10, 28, a - 1.1, a); c.stroke(); c.lineWidth = 1;
      [-24, -6, 12].forEach((bx) => c.strokeRect(bx, 27, 12, 9));
    },
    'stack / heap'(c, t) {
      [-30, -12, 6].forEach((y) => c.strokeRect(-48, y, 34, 15));
      const objects = [[30, -20], [36, 14]];
      objects.forEach(([x, y], i) => {
        const fromY = -22 + i * 18, p = (t * 0.35 + i * 0.5) % 1;
        ring(c, x, y, 11);
        line(c, -14, fromY, x - 11, y);
        dot(c, -14 + (x + 3) * p, fromY + (y - fromY) * p, 2.5);
      });
    },
    'query plan'(c, t) {
      const node = (x, y) => c.strokeRect(x - 13, y - 7, 26, 14);
      [[0, -28, -26, 0], [0, -28, 26, 0], [-26, 0, -26, 28]].forEach(([x1, y1, x2, y2]) => line(c, x1, y1 + 7, x2, y2 - 7));
      node(0, -28); node(-26, 0); node(26, 0); node(-26, 28);
      const p = (t * 0.4) % 2; // a result travels up the winning branch
      if (p < 1) dot(c, -26, 21 - 14 * p, 2.5); else dot(c, -26 + 26 * (p - 1), -7 - 14 * (p - 1), 2.5);
    },
    'OSI layers'(c, t) {
      const active = Math.floor(t * 2) % 7;
      for (let i = 0; i < 7; i++) {
        const y = -36 + i * 11;
        c.strokeRect(-32, y, 64, 7);
        if (i === active) tint(c, 0.6, () => c.fillRect(-32, y, 64, 7));
      }
    },
    'attention'(c, t) {
      const xs = [-36, -12, 12, 36];
      xs.forEach((a, i) => xs.forEach((b, j) => tint(c, 0.15 + 0.85 * Math.max(0, Math.sin(t * 0.8 + i * 2.1 + j * 1.3)) ** 3, () => line(c, a, -18, b, 18))));
      xs.forEach((x) => { c.strokeRect(x - 9, -30, 18, 12); c.strokeRect(x - 9, 18, 18, 12); });
    },
    'earth axis'(c, t) {
      c.save(); c.rotate(0.41); // 23.5 degrees
      ring(c, 0, 0, 27);
      line(c, 0, -40, 0, 40);
      [0, 1, 2].forEach((i) => { c.beginPath(); c.ellipse(0, 0, Math.abs(Math.cos(t * 0.5 + i * TAU / 6)) * 27, 27, 0, 0, TAU); tint(c, 0.6, () => c.stroke()); });
      c.restore();
    },
  };

  return { DIAGRAMS };
});

/* ---- js/ui/lab-bench.js ---- */
/**
 * LabBench: hover animation behind the catalogue hero. Small single-colour
 * diagrams of the playgrounds (event loop, stack vs heap, query plan, OSI
 * layers, attention, Earth's axis) sit beside the headline. CSS reveals the
 * canvas while the hero is hovered, and it only animates during that time.
 *   new JB.home.LabBench(canvas).mount()
 */
JB.module('home.LabBench', (JB) => {
  const Component = JB.require('core.Component');
  const { DIAGRAMS } = JB.require('home.parts.LabBenchDiagrams');

  class LabBench extends Component {
    init() {
      this.ctx = this.el.getContext('2d');
      this.t = 0;
      this.hovered = false;
      this.color = '';
      this.paintColors();
      this.resize();

      const ro = this.observe(new ResizeObserver(() => { this.resize(); this.draw(); }));
      ro.observe(this.el);
      this.addCleanup(JB.theme.onChange(() => { this.paintColors(); this.draw(); }));

      if (JB.dom.prefersReducedMotion()) return; // CSS still reveals the still diagrams
      const band = this.el.parentElement;
      this.listen(band, 'pointerenter', () => { this.hovered = true; });
      this.listen(band, 'pointerleave', () => { this.hovered = false; });
      this.every((dt) => { if (this.hovered) { this.t += dt; this.draw(); } });
    }

    paintColors() {
      this.color = getComputedStyle(document.documentElement).getPropertyValue('--jb-blue').trim();
    }

    resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h || (w === this.w && h === this.h)) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = w; this.h = h;
      this.el.width = Math.round(w * dpr); this.el.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /** Three diagrams down each side; narrow screens have no room beside the text. */
    draw() {
      const c = this.ctx, { w, h } = this;
      if (!w) return;
      c.clearRect(0, 0, w, h);
      if (w < 1180) return;
      const side = (w - 880) / 2;
      c.strokeStyle = c.fillStyle = this.color;
      c.font = '500 10px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      Object.entries(DIAGRAMS).forEach(([label, paint], i) => {
        c.save();
        c.translate(i < 3 ? side * 0.5 : w - side * 0.5, h * (0.18 + (i % 3) * 0.31));
        c.lineWidth = 1;
        c.globalAlpha = 0.34;
        paint(c, this.t);
        c.globalAlpha = 0.6;
        c.fillText(label, 0, 56);
        c.restore();
      });
    }
  }
  return LabBench;
});

/* ---- js/ui/hood.js ---- */
/**
 * Hood: draws HoodSim on three plates that can be pulled apart (slider), turned (drag) and slowed down (slider).
 * It opens by itself the first time it is seen, and only runs while it is on screen.
 *   new JB.home.Hood(element).mount()
 */
JB.module('home.Hood', (JB) => {
  const Component = JB.require('core.Component');
  const HoodSim = JB.require('home.HoodSim');
  const { DATA, KEEP } = HoodSim;
  const OPEN = 0.72;

  const gear = (x, y, r, teeth) => {
    const at = (a, d) => (x + Math.cos(a) * d).toFixed(1) + ' ' + (y + Math.sin(a) * d).toFixed(1), one = Math.PI * 2 / teeth;
    const rim = Array.from({ length: teeth }, (_, i) => [[0, r], [0.14, r + 11], [0.36, r + 11], [0.5, r]].map(([f, d]) => at((i + f) * one, d)).join('L')).join('L');
    return '<path fill-rule="evenodd" d="M' + rim + 'ZM' + (x - r * 0.36) + ' ' + y + 'a' + r * 0.36 + ' ' + r * 0.36 + ' 0 1 0 ' + r * 0.72 + ' 0a' + r * 0.36 + ' ' + r * 0.36 + ' 0 1 0 ' + -r * 0.72 + ' 0Z"/>';
  };

  class Hood extends Component {
    init() {
      const one = (s) => this.el.querySelector(s), all = (s) => Array.from(this.el.querySelectorAll(s));
      this.sim = new HoodSim(); this.car = one('.hood-car'); this.tick = one('[data-tick]'); this.line = one('[data-line]'); this.dot = one('[data-dot]');
      this.gears = all('[data-gear]'); this.gears[0].innerHTML = gear(112, 100, 50, 12); this.gears[1].innerHTML = gear(214, 100, 34, 8);
      one('[data-rows]').innerHTML = DATA.map((v, i) => '<rect x="24" y="' + (20 + i * 28) + '" width="' + (v * 252).toFixed(0) + '" height="18" rx="6"/>').join('');
      this.rows = all('[data-rows] rect'); this.parts = all('[data-plate], [data-layer]');
      this.lift = one('[data-lift]'); this.speed = one('[data-speed]');
      this.turn = -38; this.lifted = 0; this.goal = 0; this.seen = false;
      this.calm = JB.dom.prefersReducedMotion();

      this.listen(this.lift, 'input', () => { this.goal = this.lifted = this.lift.value / 100; this.touched = true; this.draw(); });
      this.listen(this.speed, 'input', () => this.fill(this.speed));
      this.drag(one('[data-stage]'));
      const io = this.observe(new IntersectionObserver((es) => {
        this.seen = es[es.length - 1].isIntersecting;
        if (this.seen && !this.touched) { this.touched = true; this.goal = OPEN; if (this.calm) { this.lifted = OPEN; this.lift.value = OPEN * 100; this.draw(); } }
      }, { threshold: 0.35 }));
      io.observe(this.el);
      if (!this.calm) this.every((dt) => { if (this.seen) this.frame(dt); });
      this.sim.step(0.8); this.draw();
    }

    drag(stage) {
      let from = null;
      this.listen(stage, 'pointerdown', (e) => { from = { x: e.clientX, turn: this.turn }; stage.setPointerCapture(e.pointerId); });
      this.listen(stage, 'pointermove', (e) => { if (from) { this.turn = from.turn - (e.clientX - from.x) * 0.45; this.draw(); } });
      ['pointerup', 'pointercancel'].forEach((t) => this.listen(stage, t, () => { from = null; }));
    }

    frame(dt) {
      const speed = this.speed.value / 100;
      if (Math.abs(this.goal - this.lifted) > 0.002) { this.lifted += (this.goal - this.lifted) * Math.min(1, dt * 3.2); this.lift.value = Math.round(this.lifted * 100); }
      this.sim.step(dt * (speed * speed * 1.6 + (speed > 0.01 ? 0.05 : 0)));
      this.draw();
    }

    /** The coloured part of a slider follows its knob. */
    fill(range) { range.style.setProperty('--fill', range.value + '%'); }

    draw() {
      if (this.filled !== this.lift.value) { this.filled = this.lift.value; this.fill(this.lift); }
      const s = this.sim, small = this.car.offsetWidth < 300, gap = small ? 112 : 150;
      this.car.style.setProperty('--lift', this.lifted.toFixed(3)); this.car.style.setProperty('--turn', this.turn.toFixed(1) + 'deg');
      this.tick.style.opacity = s.phase > 0.68 || this.calm ? 0 : 1;
      this.tick.style.transform = 'translateZ(' + ((s.height * 2 - 1) * this.lifted * gap + 5).toFixed(1) + 'px)';
      this.gears.forEach((g, i) => g.setAttribute('transform', i ? 'rotate(' + (-s.turn * 1.5 + 9) + ' 214 100)' : 'rotate(' + s.turn + ' 112 100)'));
      const pts = s.shown.map((v, i) => [24 + (i - s.drawn) * 252 / (KEEP - 1), 168 - v * 136]), last = pts[KEEP - 1], y = 168 - s.value * 136;
      const end = [last[0] + s.drawn * 252 / (KEEP - 1), last[1] + (y - last[1]) * s.drawn];
      this.line.setAttribute('points', pts.filter((p) => p[0] >= 20).concat([end]).map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
      this.dot.setAttribute('cx', end[0].toFixed(1)); this.dot.setAttribute('cy', end[1].toFixed(1));
      if (this.shownLayer !== s.layer || this.shownRow !== s.row) {
        this.shownLayer = s.layer; this.shownRow = s.row;
        this.parts.forEach((p) => p.classList.toggle('on', Number(p.dataset.plate || p.dataset.layer) === s.layer));
        this.rows.forEach((r, i) => r.classList.toggle('now', i === s.row));
      }
    }
  }
  return Hood;
});

/* ---- js/main/render.js ---- */
/** Drawing the catalogue. */
JB.module('home.main.render', (JB) => (app) => {
  const { qs } = JB.dom;
  Object.assign(app, { render, moveThumb });

  /* ---------- render ---------- */
  function render(opts) {
    const list = app.view.compute();
    app.grid.show(list.map((e) => e.id));
    qs('#count').textContent = app.view.summary(list.length);
    qs('#empty').hidden = list.length > 0;
    app.chips.forEach((c) => { const on = c.dataset.cat === app.view.state.category; c.classList.toggle('active', on); c.setAttribute('aria-pressed', String(on)); });
    app.sortBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === app.view.state.sort)));
    moveThumb();
    if (app.input.value !== app.view.state.query) app.input.value = app.view.state.query;
    if (!(opts && opts.skipUrl)) history.replaceState(null, '', location.pathname + app.view.toQuery() + location.hash);
  }
  app.update = (patch) => { if (app.view.set(patch)) render(); };
  function moveThumb() {
    const on = app.sortBtns.find((b) => b.dataset.sort === app.view.state.sort) || app.sortBtns[0];
    app.thumb.style.width = on.offsetWidth + 'px';
    app.thumb.style.transform = 'translateX(' + (on.offsetLeft - 3) + 'px)';
  }
});

/* ---- js/main/surprise.js ---- */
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

/* ---- js/main/commands.js ---- */
/** What the command palette offers. */
JB.module('home.main.commands', (JB) => (app) => {
  const catalog = JB.catalog.catalog;

  /* ---------- command palette ---------- */
  app.commands = () => catalog.live().map((e) => ({ group: 'Playgrounds', title: e.name, sub: e.category, keywords: e.tags.join(' '), icon: e.icon, color: e.color, run: () => { location.href = JB.address.page(e.path); } }))
    .concat([
      { group: 'Actions', title: 'Surprise me', sub: 'Open a random playground', icon: 'fa-shuffle', run: app.surprise },
      { group: 'Actions', title: 'Toggle dark mode', sub: 'Shift + D', icon: 'fa-circle-half-stroke', run: () => JB.theme.toggle() },
      { group: 'Actions', title: 'Clear filters', icon: 'fa-filter-circle-xmark', run: () => app.update({ category: 'All', query: '', sort: 'featured' }) },
      { group: 'Go to', title: 'Portfolio home', sub: 'jothibasuofficial.github.io', icon: 'fa-house', run: () => { location.href = JB.address.page('../'); } },
      { group: 'Go to', title: 'macOS desktop view', icon: 'fa-desktop', run: () => { location.href = JB.address.page('os-portfolio/'); } },
    ]);
});

/* ---- js/main/state.js ---- */
/** State and elements. */
JB.module('home.main.state', (JB) => (app) => {
  const { qs, qsa } = JB.dom;
  const catalog = JB.catalog.catalog;
  const CatalogView = JB.home.CatalogView;

  /* ---------- state ---------- */
  const categories = app.categories = catalog.categories().map((c) => c.name);
  app.view = new CatalogView(catalog.all(), CatalogView.fromQuery(location.search, categories));
  new JB.home.LabBench(qs('#lab-bench')).mount();
  app.grid = new JB.home.CardGrid(qs('#grid')).mount();
  app.input = qs('#q');
  app.chips = qsa('#filters .jb-chip');
  app.sortBtns = qsa('#sort button');

  /* ---------- segmented control thumb ---------- */
  const seg = qs('#sort');
  const thumb = app.thumb = document.createElement('span');
  thumb.className = 'jb-seg-thumb';
  seg.prepend(thumb);
});

/* ---- js/main/events.js ---- */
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

/* ---- js/main/extras.js ---- */
/** Courses, history, palette and shortcuts. */
JB.module('home.main.extras', (JB) => (app) => {
  const { qs, qsa } = JB.dom;
  const catalog = JB.catalog.catalog;
  const CatalogView = JB.home.CatalogView;
  const shortcuts = JB.shortcuts;

  /* ---------- course progress, continue strip, visited marks ---------- */
  const courses = new JB.home.CourseCards(qs('#grid')).mount();
  const cont = new JB.home.ContinueStrip(qs('#continue'), { catalog, visits: JB.visits, courses }).mount();
  courses.on('change', () => cont.render());
  app.grid.markVisited(Object.keys(JB.visits.all()));
  cont.on('cleared', () => { qsa('.pg-visited').forEach((b) => b.remove()); JB.toast('History cleared', { type: 'success' }); });
  const palette = new JB.home.CommandPalette(null, { commands: app.commands }).mount();
  qsa('[data-open-palette]').forEach((b) => b.addEventListener('click', () => palette.open()));
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  qsa('[data-mod-key]').forEach((k) => { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });

  /* ---------- shortcuts ---------- */
  shortcuts.register({ key: '/', label: 'Search playgrounds', run: () => { app.input.focus(); app.input.select(); } });
  shortcuts.register({ key: 'mod+k', label: 'Jump to… (command palette)', allowInInputs: true, run: () => palette.toggle() });
  shortcuts.register({ key: 'shift+s', label: 'Surprise me', run: app.surprise });
  shortcuts.register({ key: 'shift+d', label: 'Toggle dark mode', group: 'General', run: () => JB.theme.toggle() });
  shortcuts.register({ key: 'escape', label: 'Clear search', allowInInputs: true, when: () => document.activeElement === app.input, run: () => { if (app.input.value) app.update({ query: '' }); else app.input.blur(); } });
  qsa('[data-shortcuts]').forEach((b) => b.addEventListener('click', () => shortcuts.toggleHelp()));

  /* ---------- go ---------- */
  new JB.home.Hood(qs('#hood')).mount();
  qs('#year').textContent = new Date().getFullYear();
  app.render({ skipUrl: !location.search });
  window.addEventListener('popstate', () => { app.view.set(CatalogView.fromQuery(location.search, app.categories)); app.render({ skipUrl: true }); });
  JB.home.app = { view: app.view, grid: app.grid, courses, palette, render: app.render, update: app.update, surprise: app.surprise };
});

/* ---- js/main.js ---- */
/**
 * Catalogue page composition root (experiments/index.html).
 * Wires pure state (CatalogView) to UI components (CardGrid, CommandPalette,
 * ContinueStrip). Each piece is independently testable; this file only connects them.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.home;
  // One after the other, each in its own task, so a slow phone can paint and answer a tap in between
  const parts = [main.render, main.surprise, main.commands, main.state, main.events, main.extras];
  (function next() { const install = parts.shift(); if (!install) return; install(app); setTimeout(next); })();
});
