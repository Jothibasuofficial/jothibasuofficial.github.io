/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/core/namespace.js ---- */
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

/* ---- js/core/emitter.js ---- */
/**
 * Emitter: minimal publish/subscribe. Base class for Component and for any
 * simulation engine that needs to notify a UI without knowing about it
 * (engines emit, views subscribe: the engine stays DOM-free and testable).
 */
JB.module('core.Emitter', () => {
  class Emitter {
    constructor() { this._handlers = new Map(); }

    /** Subscribe; returns an unsubscribe function. */
    on(type, fn) {
      if (typeof fn !== 'function') throw new TypeError('Emitter.on: handler must be a function');
      if (!this._handlers.has(type)) this._handlers.set(type, new Set());
      this._handlers.get(type).add(fn);
      return () => this.off(type, fn);
    }

    once(type, fn) {
      const off = this.on(type, (payload) => { off(); fn(payload); });
      return off;
    }

    off(type, fn) {
      const set = this._handlers.get(type);
      if (set) { set.delete(fn); if (!set.size) this._handlers.delete(type); }
    }

    /** Synchronous emit. A throwing listener is reported but never breaks the others. */
    emit(type, payload) {
      const set = this._handlers.get(type);
      let n = 0;
      if (set) [...set].forEach((fn) => {
        try { fn(payload); n++; } catch (err) { (typeof console !== 'undefined') && console.error('[JB] listener for "' + type + '" failed', err); }
      });
      // Wildcard listeners hear every event, even ones nobody else subscribed to.
      if (type !== '*' && this._handlers.has('*')) this.emit('*', { type, payload });
      return n;
    }

    listenerCount(type) { const s = this._handlers.get(type); return s ? s.size : 0; }

    clear() { this._handlers.clear(); }
  }
  return Emitter;
});

/* ---- js/core/dom.js ---- */
/**
 * DOM helpers. Small, explicit and safe: `h()` builds elements without
 * innerHTML, `esc()` is the only sanctioned way to put text into an HTML string.
 */
JB.module('dom', () => {
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  /** HTML-escape any value for use inside template strings. */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

  const qs = (sel, root) => (root || document).querySelector(sel);
  const qsa = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /**
   * Create an element.  h('button', { class: 'jb-btn', onclick: fn, 'aria-label': 'Go' }, 'Go', childNode)
   * Props starting with "on" become listeners; `dataset`/`style` accept objects; `html` sets trusted markup.
   */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach((k) => {
        const v = props[k];
        if (v == null || v === false) return;
        if (k === 'class' || k === 'className') el.className = v;
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach((p) => (p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p])));
        else if (k === 'html') el.innerHTML = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      });
    }
    children.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  /**
   * addEventListener with optional delegation; returns an `off()` function.
   *   on(list, 'click', '.item', (e, item) => ...)
   */
  function on(target, type, selector, handler, options) {
    if (typeof selector === 'function') { options = handler; handler = selector; selector = null; }
    const fn = selector
      ? (e) => { const m = e.target.closest && e.target.closest(selector); if (m && target.contains(m)) handler(e, m); }
      : (e) => handler(e, target);
    target.addEventListener(type, fn, options);
    return () => target.removeEventListener(type, fn, options);
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  /** True while the user is typing in a field (shortcuts should stand down). */
  const isTyping = (el) => {
    el = el || (typeof document !== 'undefined' ? document.activeElement : null);
    if (!el) return false;
    if (el.tagName === 'INPUT') return !/^(checkbox|radio|range|button|submit|reset|color|file|image)$/i.test(el.type);
    return /^(TEXTAREA|SELECT)$/.test(el.tagName) || !!el.isContentEditable;
  };

  /** Restart a CSS animation class on an element (e.g. a "pop" on value change). */
  function replay(el, cls) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }

  const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = () => typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches;

  return { esc, qs, qsa, h, on, ready, isTyping, replay, prefersReducedMotion, canHover };
});

/* ---- js/core/store.js ---- */
/**
 * Store: namespaced, JSON-safe persistence over localStorage with an in-memory
 * fallback (private mode, sandboxed iframes, Node tests).
 *
 *   const prefs = new JB.core.Store('jb.osi');  prefs.set('speed', 2);  prefs.get('speed', 1);
 */
JB.module('core.Store', () => {
  function backend() {
    try {
      const ls = globalThis.localStorage;
      const k = '__jb_probe__';
      ls.setItem(k, '1'); ls.removeItem(k);
      return ls;
    } catch (e) {
      const mem = new Map();
      return { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
    }
  }

  class Store {
    /** @param {string} ns  key prefix; '' stores raw keys (used for legacy keys shared with the main site). */
    constructor(ns, storage) { this.ns = ns || ''; this.s = storage || backend(); }
    key(k) { return this.ns ? this.ns + ':' + k : k; }

    get(k, fallback) {
      const raw = this.s.getItem(this.key(k));
      if (raw == null) return fallback;
      try { return JSON.parse(raw); } catch (e) { return raw; }
    }

    set(k, v) {
      try { this.s.setItem(this.key(k), typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; }
    }

    remove(k) { try { this.s.removeItem(this.key(k)); } catch (e) { /* ignore */ } }

    /** Read-modify-write helper. */
    update(k, fn, fallback) { const next = fn(this.get(k, fallback)); this.set(k, next); return next; }
  }
  return Store;
});

/* ---- js/core/math.js ---- */
/**
 * Pure numeric helpers shared by simulations and motion. No DOM, fully tested.
 */
JB.module('math', () => {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  /** Frame-rate independent smoothing toward a target (lambda ~ 8-20). */
  const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
  const mapRange = (v, inMin, inMax, outMin, outMax, doClamp) => {
    const t = inMax === inMin ? 0 : (v - inMin) / (inMax - inMin);
    return lerp(outMin, outMax, doClamp ? clamp(t, 0, 1) : t);
  };
  const round = (v, dp) => { const f = Math.pow(10, dp || 0); return Math.round(v * f) / f; };

  /** One semi-implicit Euler step of a damped spring. Returns new {x, v}. */
  function spring(x, v, target, stiffness, damping, dt) {
    const a = -stiffness * (x - target) - damping * v;
    const nv = v + a * dt;
    return { x: x + nv * dt, v: nv };
  }

  const ease = {
    linear: (t) => t,
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  };

  /** Deterministic PRNG (mulberry32) so simulations and tests are reproducible. */
  function rng(seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Numerically stable softmax. */
  function softmax(xs, temperature) {
    const T = temperature || 1;
    const m = Math.max.apply(null, xs);
    const ex = xs.map((x) => Math.exp((x - m) / T));
    const sum = ex.reduce((s, x) => s + x, 0);
    return ex.map((x) => x / sum);
  }

  const formatNumber = (n, dp) => Number(n).toLocaleString('en-US', { maximumFractionDigits: dp == null ? 0 : dp, minimumFractionDigits: dp || 0 });
  const formatBytes = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; let v = Math.abs(b); while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; } return (b < 0 ? '-' : '') + round(v, v < 10 && i ? 1 : 0) + ' ' + u[i]; };
  const pad = (n, w) => String(n).padStart(w || 2, '0');

  return { clamp, lerp, damp, mapRange, round, spring, ease, rng, softmax, formatNumber, formatBytes, pad };
});

/* ---- js/core/ticker.js ---- */
/**
 * Ticker: one shared requestAnimationFrame loop for the whole page.
 * Pauses while the tab is hidden, clamps huge deltas (after sleep / tab switch),
 * and lets any number of systems subscribe without each running its own rAF.
 *
 *   const stop = JB.core.ticker.add((dt, now) => { ... });   // dt in seconds
 */
JB.module('core.ticker', () => {
  const subs = new Set();
  const raf = globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame.bind(globalThis) : (cb) => setTimeout(() => cb(Date.now()), 16);
  let running = false, last = 0, paused = false;
  const MAX_DT = 1 / 20;

  function frame(now) {
    if (!running) return;
    const dt = last ? Math.min((now - last) / 1000, MAX_DT) : 0;
    last = now;
    if (!paused) subs.forEach((fn) => { try { fn(dt, now); } catch (e) { console.error('[JB] ticker subscriber failed', e); subs.delete(fn); } });
    if (subs.size) raf(frame); else { running = false; last = 0; }
  }

  function add(fn) {
    subs.add(fn);
    if (!running) { running = true; last = 0; raf(frame); }
    return () => subs.delete(fn);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; });
  }

  return { add, get size() { return subs.size; } };
});

/* ---- js/core/component.js ---- */
/**
 * Component: the base class for every piece of UI.
 *
 * Gives subclasses a consistent lifecycle and leak-free teardown:
 *   - options merged from `static defaults` (subclass defaults extend parent defaults)
 *   - this.listen() / this.observe() / this.every() are tracked and released in destroy()
 *   - Emitter methods (on/emit) for outward events, so parents subscribe instead of reaching in
 *
 *   class Counter extends JB.core.Component {
 *     static defaults = { step: 1 };
 *     init() { this.n = 0; this.listen(this.el, 'click', () => this.inc()); }
 *     inc() { this.n += this.opts.step; this.el.textContent = this.n; this.emit('change', this.n); }
 *   }
 *   new Counter(button).mount();
 */
JB.module('core.Component', (JB) => {
  const Emitter = JB.require('core.Emitter');

  function collectDefaults(ctor) {
    const chain = [];
    for (let c = ctor; c && c !== Emitter; c = Object.getPrototypeOf(c)) if (Object.prototype.hasOwnProperty.call(c, 'defaults')) chain.unshift(c.defaults);
    return Object.assign({}, ...chain);
  }

  class Component extends Emitter {
    constructor(el, opts) {
      super();
      this.el = el || null;
      this.opts = Object.assign(collectDefaults(this.constructor), opts || {});
      this._cleanups = [];
      this.mounted = false;
    }

    /** Override in subclasses. Called once by mount(). */
    init() {}

    mount() {
      if (this.mounted) return this;
      this.mounted = true;
      this.init();
      this.emit('mount', this);
      return this;
    }

    /** Tracked addEventListener (optional delegation selector). */
    listen(target, type, selectorOrFn, fn, options) {
      const dom = JB.require('dom');
      this._cleanups.push(dom.on(target, type, selectorOrFn, fn, options));
      return this;
    }

    /** Tracked subscription to another Emitter. */
    subscribe(emitter, type, fn) { this._cleanups.push(emitter.on(type, fn)); return this; }

    /** Tracked observer (IntersectionObserver, ResizeObserver, MutationObserver). */
    observe(observer) { this._cleanups.push(() => observer.disconnect()); return observer; }

    /** Tracked per-frame callback on the shared ticker. */
    every(fn) { this._cleanups.push(JB.require('core.ticker').add(fn)); return this; }

    /** Tracked timeout / interval. */
    later(fn, ms) { const id = setTimeout(fn, ms); this._cleanups.push(() => clearTimeout(id)); return id; }
    interval(fn, ms) { const id = setInterval(fn, ms); this._cleanups.push(() => clearInterval(id)); return id; }

    /** Register any teardown function. */
    addCleanup(fn) { this._cleanups.push(fn); return this; }

    destroy() {
      this._cleanups.splice(0).reverse().forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
      this.emit('destroy', this);
      this.clear();
      this.mounted = false;
    }

    /** Mount one instance per matching element; returns the instances. */
    static attachAll(selector, root, opts) {
      const scope = root || (typeof document !== 'undefined' ? document : null);
      if (!scope) return [];
      return Array.from(scope.querySelectorAll(selector)).map((el) => {
        const key = '__jb_' + this.name;
        if (el[key]) return el[key];
        const inst = new this(el, opts).mount();
        el[key] = inst;
        return inst;
      });
    }
  }
  return Component;
});

/* ---- js/data/catalog.js ---- */
/**
 * Catalog: read-only queries over PLAYGROUND_CATALOG (assets/js/playgrounds).
 * Pure functions only, so the catalogue page, the playground chrome, the build
 * script and the tests all agree on filtering, ordering and validation.
 */
JB.module('catalog', () => {
  const STATUSES = ['live', 'soon', 'planned'];
  const STATUS_LABEL = { live: 'Live', soon: 'Coming soon', planned: 'Planned' };

  class Catalog {
    constructor(entries) {
      if (!Array.isArray(entries)) throw new TypeError('Catalog expects an array (is assets/js/playgrounds loaded?)');
      this.entries = entries.slice();
    }

    all() { return this.entries.slice(); }
    live() { return this.entries.filter((e) => e.status === 'live'); }
    byId(id) { return this.entries.find((e) => e.id === id) || null; }

    /** Categories in first-seen order with counts, prefixed by an "All" bucket. */
    categories() {
      const map = new Map();
      this.entries.forEach((e) => map.set(e.category, (map.get(e.category) || 0) + 1));
      return [{ name: 'All', count: this.entries.length }].concat([...map].map(([name, count]) => ({ name, count })));
    }

    /** Wrap-around previous / next among live playgrounds. */
    neighbors(id) {
      const live = this.live();
      const i = live.findIndex((e) => e.id === id);
      if (i < 0 || live.length < 2) return { prev: null, next: null, index: i, total: live.length };
      return { prev: live[(i - 1 + live.length) % live.length], next: live[(i + 1) % live.length], index: i, total: live.length };
    }

    /** Lower-cased text a search query is matched against. */
    static haystack(e) {
      return [e.name, e.category, e.summary, (e.tags || []).join(' '), STATUS_LABEL[e.status] || ''].join(' ').toLowerCase();
    }

    /** Every whitespace-separated term must appear (AND search). */
    static matches(e, query, category) {
      if (category && category !== 'All' && e.category !== category) return false;
      const terms = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      const hay = Catalog.haystack(e);
      return terms.every((t) => hay.includes(t));
    }

    filter(query, category) { return this.entries.filter((e) => Catalog.matches(e, query, category)); }

    /** Path to a playground from a page `depth` folders below experiments/ (0 = experiments/index.html). */
    href(e, depth) { return e.path ? '../'.repeat(depth || 0) + e.path : null; }

    /** Returns a list of human-readable problems; empty means valid. */
    static validate(entries) {
      const errs = [];
      const seen = new Set();
      entries.forEach((e, i) => {
        const at = 'entry ' + i + (e && e.id ? ' (' + e.id + ')' : '');
        if (!e || typeof e !== 'object') { errs.push(at + ': not an object'); return; }
        ['id', 'name', 'category', 'status', 'icon', 'color', 'summary'].forEach((k) => { if (!e[k]) errs.push(at + ': missing "' + k + '"'); });
        if (e.id && !/^[a-z0-9-]+$/.test(e.id)) errs.push(at + ': id must be kebab-case');
        if (seen.has(e.id)) errs.push(at + ': duplicate id'); seen.add(e.id);
        if (e.status && !STATUSES.includes(e.status)) errs.push(at + ': unknown status "' + e.status + '"');
        if (e.color && !/^#[0-9a-f]{6}$/i.test(e.color)) errs.push(at + ': color must be #rrggbb');
        if (e.icon && !/^fa-[a-z0-9-]+$/.test(e.icon)) errs.push(at + ': icon must be a Font Awesome class like fa-bolt');
        if (e.status === 'live' && !e.path) errs.push(at + ': live playgrounds need a path');
        if (e.path && !e.path.endsWith('/')) errs.push(at + ': path must be a folder that ends in "/"');
        if (e.status === 'live' && !e.cta) errs.push(at + ': live playgrounds need a cta label');
        if (!Array.isArray(e.tags) || !e.tags.length) errs.push(at + ': tags must be a non-empty array');
      });
      return errs;
    }
  }

  Catalog.STATUS_LABEL = STATUS_LABEL;
  const instance = typeof globalThis.PLAYGROUND_CATALOG !== 'undefined' ? new Catalog(globalThis.PLAYGROUND_CATALOG) : null;
  return { Catalog, catalog: instance, STATUS_LABEL };
});

/* ---- js/services/address.js ---- */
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

/* ---- js/services/small-screen.js ---- */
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

/* ---- js/services/theme-sky/paint.js ---- */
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

/* ---- js/services/theme-sky/wave.js ---- */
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

/* ---- js/services/theme-sky/index.js ---- */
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

/* ---- js/services/theme.js ---- */
/**
 * Theme service: the only code that reads or writes the light/dark preference.
 * Shares its storage key with the main portfolio, so the choice follows the
 * visitor across the whole site, and syncs live between open tabs.
 *
 *   JB.theme.toggle();  JB.theme.onChange(mode => ...);  JB.theme.bind(button)
 *
 * Pages should also inline JB_THEME_BOOT (see README) in <head> to avoid a flash.
 */
JB.module('theme', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const Store = JB.require('core.Store');
  const sky = JB.require('themeSky');

  const KEY = 'jb-portfolio-theme';
  const MODES = ['light', 'dark'];
  const META = { light: '#ffffff', dark: '#09090e' };

  class ThemeService extends Emitter {
    constructor(store, root) {
      super();
      this.store = store || new Store('');
      this.root = root || (typeof document !== 'undefined' ? document.documentElement : null);
    }

    get() { const m = this.store.get(KEY, 'light'); return MODES.includes(m) ? m : 'light'; }

    /** Apply to the DOM without persisting (used for cross-tab sync and boot). */
    apply(mode) {
      if (!MODES.includes(mode)) throw new RangeError('Unknown theme "' + mode + '"');
      if (this.root) {
        this.root.classList.toggle('dark', mode === 'dark');
        this.root.classList.toggle('light', mode !== 'dark');
        const meta = this.root.ownerDocument && this.root.ownerDocument.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', META[mode]);
      }
      this.emit('change', mode);
      return mode;
    }

    set(mode) { this.store.set(KEY, mode); return this.apply(mode); }

    /** Flip the theme with a sunset or a sunrise. The choice is saved at once; the page follows a moment later. */
    toggle(from) {
      const mode = this.get() === 'dark' ? 'light' : 'dark';
      this.store.set(KEY, mode);
      sky.run(() => this.apply(mode), { dark: mode === 'dark', from: from || this.button });
      return mode;
    }
    onChange(fn) { return this.on('change', fn); }

    /** Wire a toggle button: keeps its aria state in sync; the sun and moon follow the page's theme in CSS. */
    bind(btn) {
      if (!btn) return () => {};
      const paint = (mode) => {
        btn.setAttribute('aria-pressed', String(mode === 'dark'));
        btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        btn.dataset.tip = mode === 'dark' ? 'Light mode' : 'Dark mode';
      };
      const onClick = () => this.toggle(btn);
      this.button = btn;
      btn.innerHTML = sky.icon();
      btn.classList.add('jb-theme-btn');
      btn.addEventListener('click', onClick);
      paint(this.get());
      const off = this.onChange(paint);
      return () => { off(); btn.removeEventListener('click', onClick); };
    }

    /** Boot: apply saved mode and follow changes made in other tabs. */
    init() {
      this.apply(this.get());
      if (typeof window !== 'undefined' && !this._synced) {
        this._synced = true;
        window.addEventListener('storage', (e) => { if (e.key === KEY && MODES.includes(e.newValue)) this.apply(e.newValue); });
      }
      return this;
    }
  }

  const theme = new ThemeService();
  theme.ThemeService = ThemeService;
  theme.KEY = KEY;
  return theme;
});

/* ---- js/services/toast.js ---- */
/**
 * Toast notifications.  JB.toast('Saved', { type: 'success' })
 * Types: info | success | error. One live region, stacked, auto-dismissed.
 */
JB.module('toast', (JB) => {
  const ICONS = { info: 'fa-wand-magic-sparkles', success: 'fa-circle-check', error: 'fa-triangle-exclamation' };
  let host = null;

  function ensureHost() {
    if (host && host.isConnected) return host;
    host = document.createElement('div');
    host.className = 'jb-toasts';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
    return host;
  }

  function toast(message, opts) {
    const o = Object.assign({ type: 'info', duration: 2200, icon: null }, opts);
    const el = document.createElement('div');
    el.className = 'jb-toast ' + o.type;
    el.innerHTML = '<i class="fa-solid ' + (o.icon || ICONS[o.type] || ICONS.info) + '" aria-hidden="true"></i><span></span>';
    el.lastChild.textContent = message;
    const box = ensureHost();
    while (box.children.length >= 3) box.firstChild.remove();
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, o.duration);
    return el;
  }
  return toast;
});

/* ---- js/services/shortcuts/sheet.js ---- */
/** The "?" help sheet. */
JB.module('.parts.ShortcutsSheet', (JB) => {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const pretty = (combo) => combo.split('+').map((p) => ({ mod: isMac ? '⌘' : 'Ctrl', shift: '⇧', alt: isMac ? '⌥' : 'Alt', space: 'Space', escape: 'Esc', arrowleft: '←', arrowright: '→', arrowup: '↑', arrowdown: '↓', enter: '↵' }[p] || p.toUpperCase()));

  class ShortcutsSheet {
    toggleHelp(force) {
      const open = force != null ? force : !this.dialog;
      if (!open) { this._close(); return; }
      if (this.dialog) return;
      const groups = {};
      this.items.filter((i) => !i.hidden && i.label).forEach((i) => { (groups[i.group] = groups[i.group] || []).push(i); });
      const esc = JB.dom.esc;
      const body = Object.keys(groups).map((g) => '<div class="jb-label" style="padding:10px 10px 4px">' + esc(g) + '</div>' +
        groups[g].map((i) => '<div><span>' + esc(i.label) + '</span><span>' + pretty(i.keys[0]).map((k) => '<kbd class="jb-kbd">' + esc(k) + '</kbd>').join('') + '</span></div>').join('')).join('');
      const d = document.createElement('div');
      d.className = 'jb-dialog';
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      d.setAttribute('aria-label', 'Keyboard shortcuts');
      d.innerHTML = '<div class="jb-dialog-box"><div class="jb-dialog-head"><i class="fa-regular fa-keyboard" aria-hidden="true"></i> Keyboard shortcuts<button class="jb-icon-btn sm" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><div class="jb-keys">' + body + '</div></div>';
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) this._close(); });
      this._esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this._close(); } };
      document.addEventListener('keydown', this._esc, true);
      document.body.appendChild(d);
      this._lastFocus = document.activeElement;
      requestAnimationFrame(() => { d.classList.add('open'); d.querySelector('[data-close]').focus(); });
      this.dialog = d;
    }

    _close() {
      const d = this.dialog;
      if (!d) return;
      this.dialog = null;
      document.removeEventListener('keydown', this._esc, true);
      d.classList.remove('open');
      setTimeout(() => d.remove(), 250);
      if (this._lastFocus && this._lastFocus.focus) this._lastFocus.focus();
    }
  }

  return { ShortcutsSheet, pretty };
});

/* ---- js/services/shortcuts.js ---- */
/**
 * Keyboard shortcut registry with a built-in "?" help sheet.
 * Every playground registers its keys here instead of adding raw keydown
 * listeners, so keys never collide and are always discoverable.
 *
 *   JB.shortcuts.register({ key: 'space', label: 'Play / pause', run: () => sim.toggle() });
 *   JB.shortcuts.register({ key: 'mod+k', label: 'Command palette', run, allowInInputs: true });
 */
JB.module('shortcuts', (JB) => {
  const { pretty } = JB.require('.parts.ShortcutsSheet');
  const ShortcutsSheet = JB.require('.parts.ShortcutsSheet').ShortcutsSheet;

  /** Normalise a KeyboardEvent (or a combo string) to "mod+shift+k" form. */
  function comboOf(e) {
    const parts = [];
    if (e.metaKey || e.ctrlKey) parts.push('mod');
    if (e.altKey) parts.push('alt');
    if (e.shiftKey && (e.key.length > 1 || /^[a-z]$/i.test(e.key))) parts.push('shift');
    let k = e.key === ' ' ? 'space' : e.key.toLowerCase();
    if (k === 'esc') k = 'escape';
    parts.push(k);
    return parts.join('+');
  }
  const normalise = (s) => s.toLowerCase().split('+').map((p) => (p === 'cmd' || p === 'ctrl' ? 'mod' : p === 'esc' ? 'escape' : p)).join('+');

  class Shortcuts extends ShortcutsSheet {
    constructor() { super(); this.items = []; this._bound = false; this.dialog = null; }

    register(def) {
      const list = [].concat(def.key).map(normalise);
      const item = Object.assign({ group: 'This playground', allowInInputs: false, hidden: false }, def, { keys: list });
      this.items.push(item);
      this._bind();
      return () => { this.items = this.items.filter((i) => i !== item); };
    }

    handle(e) {
      const combo = comboOf(e);
      const typing = JB.dom.isTyping(e.target);
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if (!it.keys.includes(combo)) continue;
        if (typing && !it.allowInInputs) continue;
        if (it.when && !it.when()) continue;
        e.preventDefault();
        it.run(e);
        return true;
      }
      return false;
    }

    _bind() {
      if (this._bound || typeof document === 'undefined') return;
      this._bound = true;
      document.addEventListener('keydown', (e) => this.handle(e));
      this.items.push({ keys: ['?', 'shift+?'], label: 'Show keyboard shortcuts', group: 'General', run: () => this.toggleHelp() });
    }
  }

  const shortcuts = new Shortcuts();
  shortcuts.Shortcuts = Shortcuts;
  shortcuts.comboOf = comboOf;
  shortcuts.normalise = normalise;
  shortcuts.pretty = pretty;
  return shortcuts;
});

/* ---- js/services/visits.js ---- */
/**
 * Visits: remembers which playgrounds a visitor opened (and when), so the
 * catalogue can mark them and offer "continue where you left off".
 * Stored locally only; nothing leaves the browser.
 */
JB.module('visits', (JB) => {
  const Store = JB.require('core.Store');

  class Visits {
    constructor(store) { this.store = store || new Store('jb.playgrounds'); }
    all() { const v = this.store.get('visits', {}); return v && typeof v === 'object' ? v : {}; }
    record(id, at) { return this.store.update('visits', (v) => Object.assign({}, v, { [id]: at || Date.now() }), {}); }
    has(id) { return Object.prototype.hasOwnProperty.call(this.all(), id); }
    /** Most recent first. */
    recent(limit) { return Object.entries(this.all()).sort((a, b) => b[1] - a[1]).slice(0, limit || 5).map(([id, at]) => ({ id, at })); }
    clear() { this.store.remove('visits'); }
  }

  const visits = new Visits();
  visits.Visits = Visits;
  return visits;
});

/* ---- js/services/share.js ---- */
/**
 * Share: a [data-share] button that shares the current page.
 * Phones and tablets get the system share sheet; everything else gets a small
 * menu (copy link, LinkedIn, WhatsApp, X, email). Boot wires every [data-share].
 * The link keeps ?query and #hash, so a filter or a course lesson can be shared too.
 */
JB.module('share', (JB) => {
  const { h, qs, canHover } = JB.require('dom');

  /** Public link of a page. From file:// the canonical link is the only one that works for others. */
  function pageUrl(loc, canonical) {
    if (loc.protocol === 'file:' && canonical) return canonical;
    const hash = loc.hash === '#main' ? '' : loc.hash; // left behind by the skip link
    return loc.origin + loc.pathname.replace(/index\.html$/, '') + loc.search + hash;
  }

  function targets(url, title) {
    const u = encodeURIComponent(url), t = encodeURIComponent(title);
    return [
      { id: 'linkedin', label: 'LinkedIn', icon: 'fa-brands fa-linkedin', href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u },
      { id: 'whatsapp', label: 'WhatsApp', icon: 'fa-brands fa-whatsapp', href: 'https://wa.me/?text=' + encodeURIComponent(title + ' ' + url) },
      { id: 'x', label: 'X (Twitter)', icon: 'fa-brands fa-twitter', href: 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t },
      { id: 'email', label: 'Email', icon: 'fa-solid fa-envelope', href: 'mailto:?subject=' + t + '&body=' + u },
    ];
  }

  function current() {
    const canonical = qs('link[rel="canonical"]');
    return { title: document.title, url: pageUrl(location, canonical && canonical.href) };
  }

  async function copy(url) {
    try { await navigator.clipboard.writeText(url); JB.toast('Link copied', { type: 'success' }); }
    catch (e) { JB.toast('Could not copy. Copy the link from the address bar.', { type: 'error', duration: 3500 }); }
  }

  function bind(btn) {
    let menu = null;
    btn.setAttribute('aria-expanded', 'false');

    const onOutside = (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(); };
    const onEsc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); btn.focus(); } };

    function close() {
      if (!menu) return;
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('keydown', onEsc, true);
      menu.remove();
      menu = null;
      btn.setAttribute('aria-expanded', 'false');
    }

    function open() {
      const { url, title } = current();
      const icon = (cls) => h('i', { class: cls, 'aria-hidden': 'true' });
      menu = h('div', { class: 'jb-share-menu', role: 'group', 'aria-label': 'Share this page' },
        h('button', { type: 'button', 'data-share-to': 'copy', onclick: () => { close(); btn.focus(); copy(url); } }, icon('fa-solid fa-link'), 'Copy link'),
        targets(url, title).map((t) => h('a', { href: t.href, 'data-share-to': t.id, target: t.id === 'email' ? null : '_blank', rel: 'noopener', onclick: () => close() }, icon(t.icon), t.label)));
      // keys pressed in the menu belong to the menu, not to the playground's shortcuts
      menu.addEventListener('keydown', (e) => e.stopPropagation());
      menu.addEventListener('focusout', (e) => { if (e.relatedTarget && menu && !menu.contains(e.relatedTarget) && e.relatedTarget !== btn) close(); });
      btn.after(menu);
      btn.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', onOutside, true);
      document.addEventListener('keydown', onEsc, true);
      menu.firstChild.focus({ preventScroll: true });
    }

    btn.addEventListener('click', () => {
      if (menu) { close(); return; }
      if (navigator.share && !canHover()) {
        navigator.share(current()).catch((e) => { if (e.name !== 'AbortError') open(); }); // AbortError: the visitor closed the sheet
      } else open();
    });
  }

  return { bind, pageUrl, targets };
});

/* ---- js/motion/behavior.js ---- */
/**
 * Behavior: a Component that attaches itself declaratively from a data attribute.
 *
 *   class Magnetic extends Behavior { static attr = 'magnetic'; static hoverOnly = true; init() { ... } }
 *   Magnetic.auto();      // mounts on every [data-magnetic] that is not mounted yet
 *
 * Subclasses declare their capability needs (`motionSafe`, `hoverOnly`) and the
 * base class decides whether to run, so accessibility rules live in one place.
 * Also hosts the shared pointer tracker so N behaviours cost one listener.
 */
JB.module('motion.Behavior', (JB) => {
  const Component = JB.require('core.Component');

  /** One passive pointer listener for the whole page. */
  const pointer = { x: -9999, y: -9999, pageX: -9999, pageY: -9999, inside: false, _bound: false };
  function bindPointer() {
    if (pointer._bound || typeof window === 'undefined') return;
    pointer._bound = true;
    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.pageX = e.pageX; pointer.pageY = e.pageY; pointer.inside = true;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { pointer.inside = false; });
    document.documentElement.addEventListener('mouseleave', () => { pointer.inside = false; });
  }

  class Behavior extends Component {
    /** data-<attr> that activates this behaviour. */
    static attr = '';
    /** Skip entirely when the user prefers reduced motion. */
    static motionSafe = true;
    /** Skip on touch-only devices. */
    static hoverOnly = false;

    static get selector() { return '[data-' + this.attr + ']'; }

    static enabled() {
      const dom = JB.require('dom');
      if (this.motionSafe && dom.prefersReducedMotion()) return false;
      if (this.hoverOnly && !dom.canHover()) return false;
      return true;
    }

    static auto(root) {
      if (!this.attr || !this.enabled()) return [];
      bindPointer();
      return this.attachAll(this.selector, root);
    }

    /** Raw attribute value, e.g. data-magnetic="0.3" -> "0.3". */
    get value() { return this.el.getAttribute('data-' + this.constructor.attr); }
    num(fallback) { const v = parseFloat(this.value); return Number.isFinite(v) ? v : fallback; }
  }

  Behavior.pointer = pointer;
  Behavior.bindPointer = bindPointer;
  return Behavior;
});

/* ---- js/motion/magnetic.js ---- */
/**
 * Magnetic: element drifts toward a nearby cursor with a spring-like lerp.
 * Writes the independent `translate` property so it composes with any CSS
 * `transform` the element already animates (hover lifts, tilt, etc).
 *   <a class="jb-btn" data-magnetic="0.25">   (value = pull strength, default 0.2)
 */
JB.module('motion.Magnetic', (JB) => {
  const Behavior = JB.require('motion.Behavior');
  const { lerp } = JB.require('math');

  class Magnetic extends Behavior {
    static attr = 'magnetic';
    static hoverOnly = true;
    static defaults = { radius: 24, ease: 0.16 };

    init() {
      this.x = 0; this.y = 0;
      const strength = this.num(0.2);
      const p = Behavior.pointer;
      this.every(() => {
        const r = this.el.getBoundingClientRect();
        let tx = 0, ty = 0;
        if (p.inside && r.width) {
          const dx = p.x - (r.left + r.width / 2), dy = p.y - (r.top + r.height / 2);
          const reach = Math.max(r.width, r.height) * 0.75 + this.opts.radius;
          if (Math.hypot(dx, dy) < reach) { tx = dx * strength; ty = dy * strength * 1.3; }
        }
        this.x = lerp(this.x, tx, this.opts.ease); this.y = lerp(this.y, ty, this.opts.ease);
        if (Math.abs(this.x) < 0.02 && Math.abs(this.y) < 0.02 && !tx && !ty) { if (this.el.style.translate) this.el.style.translate = ''; return; }
        this.el.style.translate = this.x.toFixed(2) + 'px ' + this.y.toFixed(2) + 'px';
      });
      this.addCleanup(() => { this.el.style.translate = ''; });
    }
  }
  return Magnetic;
});

/* ---- js/motion/reveal.js ---- */
/**
 * Reveal: fades/slides elements in the first time they scroll into view.
 *   <h2 data-reveal>…</h2>  <div data-reveal="left">  <ul data-stagger> <li data-reveal> … (auto delays)
 * CSS (motion.css) owns the motion; this only flips `.is-in` and sets --d.
 */
JB.module('motion.Reveal', (JB) => {
  const Behavior = JB.require('motion.Behavior');

  class Reveal extends Behavior {
    static attr = 'reveal';
    static motionSafe = false; // always runs; reduced-motion CSS makes it instant
    static defaults = { step: 70, maxDelay: 560 };
    static io = null;

    static observer() {
      if (Reveal.io || typeof IntersectionObserver === 'undefined') return Reveal.io;
      Reveal.io = new IntersectionObserver((entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); Reveal.io.unobserve(en.target); }
      }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      return Reveal.io;
    }

    init() {
      const parent = this.el.parentElement;
      if (parent && parent.hasAttribute('data-stagger') && !this.el.style.getPropertyValue('--d')) {
        const i = Array.prototype.indexOf.call(parent.children, this.el);
        this.el.style.setProperty('--d', Math.min(i * this.opts.step, this.opts.maxDelay) + 'ms');
      }
      const io = Reveal.observer();
      if (!io) { this.el.classList.add('is-in'); return; }
      io.observe(this.el);
      this.addCleanup(() => io.unobserve(this.el));
    }
  }
  return Reveal;
});

/* ---- js/motion/spotlight.js ---- */
/**
 * Spotlight: a soft radial light that follows the cursor across a surface.
 * Pair with the .jb-spot class (components.css) which renders the gradient.
 *   <article class="jb-card jb-spot" data-spotlight>
 */
JB.module('motion.Spotlight', (JB) => {
  const Behavior = JB.require('motion.Behavior');

  class Spotlight extends Behavior {
    static attr = 'spotlight';
    static hoverOnly = true;

    init() {
      this.el.classList.add('jb-spot');
      this.listen(this.el, 'pointermove', (e) => {
        const r = this.el.getBoundingClientRect();
        this.el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        this.el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    }
  }
  return Spotlight;
});

/* ---- js/motion/tilt.js ---- */
/**
 * Tilt: subtle 3D perspective tilt with a moving glare highlight.
 *   <article data-tilt="6">   (value = max degrees, default 5)
 */
JB.module('motion.Tilt', (JB) => {
  const Behavior = JB.require('motion.Behavior');
  const { clamp } = JB.require('math');

  class Tilt extends Behavior {
    static attr = 'tilt';
    static hoverOnly = true;

    init() {
      const max = this.num(5);
      if (!this.el.querySelector(':scope > .jb-glare')) {
        const g = document.createElement('span'); g.className = 'jb-glare'; g.setAttribute('aria-hidden', 'true');
        this.el.appendChild(g);
      }
      this.listen(this.el, 'pointermove', (e) => {
        const r = this.el.getBoundingClientRect();
        const px = clamp((e.clientX - r.left) / r.width, 0, 1), py = clamp((e.clientY - r.top) / r.height, 0, 1);
        this.el.classList.add('tilting');
        this.el.style.setProperty('--rx', ((0.5 - py) * max * 2).toFixed(2) + 'deg');
        this.el.style.setProperty('--ry', ((px - 0.5) * max * 2).toFixed(2) + 'deg');
        this.el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        this.el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        this.el.style.setProperty('--lift', '-4px');
      }, { passive: true });
      this.listen(this.el, 'pointerleave', () => {
        this.el.classList.remove('tilting');
        ['--rx', '--ry', '--lift'].forEach((p) => this.el.style.removeProperty(p));
      });
    }
  }
  return Tilt;
});

/* ---- js/motion/count-up.js ---- */
/**
 * CountUp: animates a number from 0 to its target when first visible.
 *   <b data-count-up="14">14</b>   <b data-count-up="99.9" data-decimals="1" data-suffix="%">
 * The final value is already in the markup, so no-JS and reduced motion read correctly.
 */
JB.module('motion.CountUp', (JB) => {
  const Behavior = JB.require('motion.Behavior');
  const { ease, formatNumber } = JB.require('math');

  class CountUp extends Behavior {
    static attr = 'count-up';
    static defaults = { duration: 1400 };

    /** Pure frame function (exported for tests): value at progress t in [0,1]. */
    static valueAt(target, t) { return target * ease.outExpo(Math.min(1, Math.max(0, t))); }

    init() {
      const target = this.num(0);
      const dp = parseInt(this.el.dataset.decimals || '0', 10);
      const suffix = this.el.dataset.suffix || '';
      const render = (v) => { this.el.textContent = formatNumber(v, dp) + suffix; };
      const run = () => {
        const t0 = performance.now();
        const stop = JB.require('core.ticker').add(() => {
          const t = (performance.now() - t0) / this.opts.duration;
          render(CountUp.valueAt(target, t));
          if (t >= 1) { stop(); render(target); }
        });
        this.addCleanup(stop);
      };
      render(0);
      if (typeof IntersectionObserver === 'undefined') { render(target); return; }
      const io = this.observe(new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.4 }));
      io.observe(this.el);
    }

    /** Re-run toward a new value (e.g. live counters). */
    static set(el, value) { el.setAttribute('data-count-up', value); el.textContent = formatNumber(value, parseInt(el.dataset.decimals || '0', 10)) + (el.dataset.suffix || ''); }
  }
  return CountUp;
});

/* ---- js/motion/ripple.js ---- */
/**
 * Ripple: material-style press feedback from the exact pointer position.
 * Auto-applies to .jb-btn and any [data-ripple].
 */
JB.module('motion.Ripple', (JB) => {
  const Behavior = JB.require('motion.Behavior');

  class Ripple extends Behavior {
    static attr = 'ripple';
    static get selector() { return '[data-ripple], .jb-btn'; }

    init() {
      this.listen(this.el, 'pointerdown', (e) => {
        if (e.button !== 0) return;
        const r = this.el.getBoundingClientRect();
        const size = Math.max(r.width, r.height) * 2;
        const s = document.createElement('span');
        s.className = 'jb-ripple';
        s.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px';
        this.el.appendChild(s);
        setTimeout(() => s.remove(), 650);
      });
    }
  }
  return Ripple;
});

/* ---- js/motion/letters.js ---- */
/**
 * Letters: splits a word into characters that lift and colour toward the cursor
 * (the "Engineering Jothibasu" effect from the main portfolio hero).
 *   <span data-letters>poking at it.</span>
 * Screen readers still get the whole word via aria-label.
 */
JB.module('motion.Letters', (JB) => {
  const Behavior = JB.require('motion.Behavior');

  class Letters extends Behavior {
    static attr = 'letters';
    static hoverOnly = true;
    static defaults = { radius: 180, lift: 10, scale: 0.15 };

    init() {
      const text = this.el.textContent;
      this.el.setAttribute('aria-label', text);
      this.el.classList.add('jb-letters');
      this.el.innerHTML = '';
      this.chars = Array.from(text).map((c) => {
        const s = document.createElement('span');
        s.className = 'ch'; s.setAttribute('aria-hidden', 'true');
        s.textContent = c === ' ' ? ' ' : c;
        this.el.appendChild(s);
        return s;
      });
      const { radius, lift, scale } = this.opts;
      this.listen(window, 'pointermove', (e) => {
        this.chars.forEach((ch) => {
          const r = ch.getBoundingClientRect();
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
          if (d < radius) {
            const p = (radius - d) / radius;
            ch.style.color = 'var(--jb-pink)';
            ch.style.transform = 'translateY(' + (-lift * p).toFixed(2) + 'px) scale(' + (1 + scale * p).toFixed(3) + ')';
          } else if (ch.style.transform) { ch.style.color = ''; ch.style.transform = ''; }
        });
      }, { passive: true });
      this.addCleanup(() => { this.el.textContent = text; });
    }
  }
  return Letters;
});

/* ---- js/motion/ambient.js ---- */
/**
 * Ambient: the page background shared with the main portfolio: blurred brand
 * orbs that parallax against the cursor.
 *   <div class="jb-ambient" data-ambient>…</div>   (JB.chrome injects one automatically)
 */
JB.module('motion.Ambient', (JB) => {
  const Behavior = JB.require('motion.Behavior');
  const { lerp } = JB.require('math');

  class Ambient extends Behavior {
    static attr = 'ambient';
    static hoverOnly = true;

    static markup() {
      return '<i class="jb-orb a"></i><i class="jb-orb b"></i>';
    }

    init() {
      if (!this.el.children.length) this.el.innerHTML = Ambient.markup();
      const orbs = this.el.querySelectorAll('.jb-orb');
      const p = Behavior.pointer;
      let ox = 0, oy = 0;
      this.every(() => {
        if (!p.inside) return;
        const tx = (p.x / innerWidth - 0.5) * 30, ty = (p.y / innerHeight - 0.5) * 30;
        ox = lerp(ox, tx, 0.05); oy = lerp(oy, ty, 0.05);
        orbs.forEach((o, i) => { const k = i ? -1 : 1; o.style.transform = 'translate(' + (ox * k).toFixed(1) + 'px,' + (oy * k).toFixed(1) + 'px)'; });
      });
    }
  }
  return Ambient;
});

/* ---- js/motion/scroll-progress.js ---- */
/**
 * ScrollProgress: scales an element on X with page (or container) scroll.
 *   <div class="jb-top-progress" data-scroll-progress></div>
 *   <div data-scroll-progress="#modal-body">   (track a specific scroller)
 */
JB.module('motion.ScrollProgress', (JB) => {
  const Behavior = JB.require('motion.Behavior');

  class ScrollProgress extends Behavior {
    static attr = 'scroll-progress';
    static motionSafe = false;

    static ratio(scrollTop, scrollHeight, clientHeight) {
      const max = scrollHeight - clientHeight;
      return max > 0 ? Math.min(1, Math.max(0, scrollTop / max)) : 0;
    }

    init() {
      const sel = this.value;
      const scroller = sel ? document.querySelector(sel) : null;
      const src = scroller || document.scrollingElement || document.documentElement;
      const target = scroller || window;
      const update = () => { this.el.style.transform = 'scaleX(' + ScrollProgress.ratio(src.scrollTop, src.scrollHeight, src.clientHeight).toFixed(4) + ')'; };
      this.listen(target, 'scroll', update, { passive: true });
      this.listen(window, 'resize', update, { passive: true });
      requestAnimationFrame(update); // measuring right now would lay the page out an extra time
    }
  }
  return ScrollProgress;
});

/* ---- js/layout/chrome.js ---- */
/**
 * Chrome: renders the shared playground header from the catalogue, so every
 * playground gets identical navigation, theme switching, prev/next links and a
 * shortcuts sheet without copying markup.
 *
 *   <body data-playground="osi-model">   + JB.boot  ->  header is mounted automatically
 *   <div id="jb-chrome"></div>           optional placeholder (otherwise prepended to <body>)
 *
 * Paths are resolved from `depth` (folders below experiments/, default 1).
 */
JB.module('chrome', (JB) => {
  const { esc, h } = JB.require('dom');

  function headerHTML(entry, nav, depth) {
    const up = '../'.repeat(depth);
    const site = up + '../';
    const link = (e, dir) => e ? '<a class="jb-icon-btn sm hide-sm" href="' + esc(up + e.path) + '" data-nav="' + dir + '" aria-label="' + (dir === 'prev' ? 'Previous' : 'Next') + ' playground: ' + esc(e.name) + '" data-tip="' + esc(e.name) + '"><i class="fa-solid fa-chevron-' + (dir === 'prev' ? 'left' : 'right') + '" aria-hidden="true"></i></a>' : '';
    return '' +
      '<div class="jb-top-in">' +
        '<a class="jb-logo" href="' + site + '" aria-label="Jothibasu, portfolio home" data-magnetic="0.15"><img src="' + site + 'assets/images/web/logo-96.webp" alt="Jothibasu" width="36" height="30"></a>' +
        '<nav class="jb-crumbs" aria-label="Breadcrumb">' +
          '<span class="sep hide-sm" aria-hidden="true">/</span>' +
          '<a href="' + up + '" class="hide-sm"><i class="fa-solid fa-flask" aria-hidden="true"></i> Playgrounds</a>' +
          '<span class="sep" aria-hidden="true">/</span>' +
          '<span class="here" aria-current="page"><i class="fa-solid ' + esc(entry.icon) + '" aria-hidden="true"></i><span>' + esc(entry.name) + '</span></span>' +
        '</nav>' +
        '<div class="jb-top-actions">' +
          link(nav.prev, 'prev') +
          (nav.total ? '<span class="jb-mono jb-muted hide-sm" style="font-size:.72rem;font-weight:700" aria-label="Playground ' + (nav.index + 1) + ' of ' + nav.total + '">' + String(nav.index + 1).padStart(2, '0') + '/' + String(nav.total).padStart(2, '0') + '</span>' : '') +
          link(nav.next, 'next') +
          '<button type="button" class="jb-icon-btn hide-sm" data-shortcuts aria-label="Keyboard shortcuts" data-tip="Shortcuts (?)"><i class="fa-regular fa-keyboard" aria-hidden="true"></i></button>' +
          '<button type="button" class="jb-icon-btn" data-share aria-label="Share this page" data-tip="Share"><i class="fa-solid fa-share-nodes" aria-hidden="true"></i></button>' +
          '<button type="button" class="jb-icon-btn" data-theme-toggle data-magnetic="0.2"></button>' +
        '</div>' +
      '</div>';
  }

  const chrome = {
    /** Mount the header for playground `id`. Returns the header element. */
    mount(opts) {
      const o = Object.assign({ depth: 1, ambient: true }, opts);
      const catalog = JB.require('catalog').catalog;
      if (!catalog) throw new Error('[JB] chrome needs assets/js/playgrounds loaded before the JB bundle');
      const entry = catalog.byId(o.id);
      if (!entry) throw new Error('[JB] Unknown playground "' + o.id + '". Add it to assets/js/playgrounds');

      const doc = document;
      doc.body.classList.add('jb-pg');
      doc.body.style.setProperty('--pg-color', entry.color);
      if (!doc.title || doc.title === entry.id) doc.title = entry.name + ' | Interactive Playground | Jothibasu';

      const nav = catalog.neighbors(entry.id);
      const header = h('header', { class: 'jb-top', id: 'jb-top', html: headerHTML(entry, nav, o.depth) });
      const slot = doc.getElementById('jb-chrome');
      if (slot) slot.replaceWith(header); else doc.body.prepend(header);

      if (!doc.querySelector('.jb-skip')) {
        const main = doc.querySelector('main, [role="main"]');
        if (main) { if (!main.id) main.id = 'main'; header.before(h('a', { class: 'jb-skip', href: '#' + main.id }, 'Skip to playground')); }
      }
      if (o.ambient && !doc.querySelector('.jb-ambient') && doc.body.dataset.ambient !== 'off') {
        doc.body.prepend(h('div', { class: 'jb-ambient', 'data-ambient': '', 'aria-hidden': 'true' }));
      }

      const sc = JB.require('shortcuts');
      header.querySelector('[data-shortcuts]').addEventListener('click', () => sc.toggleHelp());
      const go = (e) => { if (e) location.href = JB.require('address').page('../'.repeat(o.depth) + e.path); };
      sc.register({ key: '[', label: 'Previous playground', group: 'Navigation', run: () => go(nav.prev) });
      sc.register({ key: ']', label: 'Next playground', group: 'Navigation', run: () => go(nav.next) });
      sc.register({ key: 'shift+d', label: 'Toggle dark mode', group: 'General', run: () => JB.require('theme').toggle() });

      JB.require('visits').record(entry.id);
      doc.body.append(h('script', { src: '../'.repeat(o.depth + 1) + 'assets/js/visitors.js' })); // site-wide visitor count
      chrome.entry = entry;
      return header;
    },
    headerHTML,
    entry: null,
  };
  return chrome;
});

/* ---- js/boot.js ---- */
/**
 * Boot: the composition root for shared behaviour. Runs once per page:
 *   1. theme      apply saved mode, wire every [data-theme-toggle]
 *   2. chrome     mount the playground header when <body data-playground="id">, wire every [data-share]
 *   3. motion     attach every declarative behaviour ([data-reveal], [data-magnetic] …)
 * Projects then start their own app from js/main.js, after this file.
 * Call JB.motion.refresh(container) after rendering new markup that uses data-* behaviours.
 */
JB.module('boot', (JB) => {
  const BEHAVIORS = ['Reveal', 'Magnetic', 'Spotlight', 'Tilt', 'CountUp', 'Ripple', 'Letters', 'Ambient', 'ScrollProgress'];

  JB.motion.refresh = function (root) {
    BEHAVIORS.forEach((name) => { const B = JB.motion[name]; if (B && B.auto) B.auto(root); });
  };

  function start() {
    const root = document.documentElement;
    root.classList.remove('no-js');
    root.classList.add('js');
    JB.theme.init();
    const pg = document.body.dataset.playground;
    if (pg) JB.chrome.mount({ id: pg, depth: parseInt(document.body.dataset.depth || '1', 10) });
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => { if (!b.__jbTheme) { b.__jbTheme = true; JB.theme.bind(b); } });
    document.querySelectorAll('[data-share]').forEach((b) => JB.share.bind(b));
    JB.motion.refresh(document);
    api.booted = true;
    if (pg && JB.chrome.entry.desktop) JB.smallScreen.notice(JB.chrome.entry.name);
    document.dispatchEvent(new CustomEvent('jb:ready'));
  }

  const api = { booted: false, start, BEHAVIORS };
  if (typeof document !== 'undefined') JB.dom.ready(start);
  return api;
});
