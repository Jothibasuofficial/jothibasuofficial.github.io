/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- shared/course/likes.js ---- */
/**
 * course.likes: one course, taught with the visitor's own interests. A lesson says what stays the same; a "like" says
 * what the everyday picture is about. The default is the lesson as it is written.
 *
 * A course has one file for each like in js/data/likes/:
 *   { start, want,                   words for the course page: what it starts with, what the first picture is after
 *     words, nodes, items,           for the story of every lesson: its {words}, its places, its things
 *     lessons: { lessonId: {
 *       story, title, say, icon,     the text, the caption of the second half, and what is carried around
 *       nodes, words,                places and {words} of the story only
 *       fill } } }                   {words} of the whole lesson: the story, the exercise, its buttons and its code
 */
JB.module('course.likes', () => {
  const LIST = [
    { id: 'everyday', name: 'Everyday life', icon: 'fa-mug-hot' },
    { id: 'sports', name: 'Sports', icon: 'fa-futbol' },
    { id: 'movies', name: 'Movies', icon: 'fa-film' },
    { id: 'music', name: 'Music', icon: 'fa-music' },
    { id: 'games', name: 'Games', icon: 'fa-gamepad' },
  ];

  /** "The {near} is empty" with words. {Near} is the same word with a capital. Unknown words stay as they are. */
  function fill(text, words) {
    return text.replace(/\{(\w+)\}/g, (all, key) => {
      if (words[key] != null) return words[key];
      const low = key[0].toLowerCase() + key.slice(1), word = low === key ? null : words[low];
      return word == null ? all : word[0].toUpperCase() + word.slice(1);
    });
  }

  /** The lesson in the clothes of a like. */
  function dress(lesson, like) {
    const own = ((like && like.lessons) || {})[lesson.id] || {}, base = lesson.words || {}, both = Object.assign({}, lesson.fill, own.fill);
    const words = { story: Object.assign({}, both, like && like.words, base.story, own.words), real: Object.assign({}, both, base.real) };
    const places = (list, view) => list.map(([art, name]) => [fill(art, words[view]), fill(name, words[view])]);
    const out = Object.assign({}, lesson, { words, items: like && like.items, icon: Object.assign({}, lesson.icon, own.icon && { story: own.icon }) });
    ['title', 'try', 'goal', 'code'].forEach((k) => { out[k] = fill(own[k] || lesson[k], words.real); });
    if (lesson.live) return out;
    out.story = fill(own.story || lesson.story, words.story);
    out.nodes = { story: places(own.nodes || (like && like.nodes) || lesson.nodes.story, 'story'), real: places(lesson.nodes.real, 'real') };
    out.actions = lesson.actions.map(([id, label, icon]) => [id, fill(label, words.real), fill(icon, words.real)]);
    if (lesson.modes) out.modes = lesson.modes.map(([id, label]) => [id, fill(label, words.real)]);
    if (own.say) out.demo = lesson.demo.map((d) => (d.say ? Object.assign({}, d, { say: own.say }) : d));
    return out;
  }

  /** What a course offers from its lessons: the list and look-ups, and the same for another like. */
  function wardrobe(lessons, likes) {
    const wear = (id) => {
      const list = lessons.map((l) => dress(l, likes[id]));
      return { list, byId: (x) => list.find((l) => l.id === x) || null, inLevel: (n) => list.filter((l) => l.level === n) };
    };
    return Object.assign({ likes, wear }, wear('everyday'));
  }

  return { LIST, fill, dress, wardrobe };
});

/* ---- shared/course/sim.js ---- */
/**
 * course.Sim: base class for the logic behind a lesson picture. `act(id)` runs
 * one rule and returns beats, small steps the Stage plays one after another:
 *   { say, move: [from, to], moves: [[from, to], …], carry, icon, n, land, at, result, snap }
 * Nodes are numbered from left to right. `snap` is the whole picture after the
 * beat, so the view never has to work anything out. Pure and deterministic.
 *
 * A course extends it and supplies `static get config()`:
 *   { words: { story, real }, seed: { lessonId(sim) }, rules: { lessonId(sim, actionId) } }
 */
JB.module('course.Sim', (JB) => {
  const { fill } = JB.require('course.likes');

  class Sim {
    constructor(lesson, view, mode) {
      this.lesson = lesson;
      this.view = view || 'real';
      this.words = Object.assign({}, this.constructor.config.words[this.view], (lesson.words || {})[this.view]);
      this.mode = mode || (lesson.modes ? lesson.modes[0][0] : null);
      this.reset();
    }

    reset() {
      this.now = 0; this.seq = 0; this.step = 0; this.done = false;
      this.stores = {}; this.tags = {}; this.off = []; this.meter = '';
      this.start();
      const seed = this.constructor.config.seed[this.lesson.id];
      if (seed) seed(this);
    }

    /** Extra starting state for a course. */
    start() {}

    setMode(mode) {
      if (!(this.lesson.modes || []).some((m) => m[0] === mode)) throw new RangeError('Unknown mode "' + mode + '"');
      this.mode = mode;
      if (!this.lesson.keep) this.reset();
    }

    act(id) {
      if (!this.lesson.actions.some((a) => a[0] === id)) throw new RangeError('Unknown action "' + id + '"');
      this.beats = [];
      this.constructor.config.rules[this.lesson.id](this, id);
      return { beats: this.beats, done: this.done };
    }

    /* ---------- helpers used by the rules ---------- */
    get icon() { return (this.lesson.icon || {})[this.view] || 'fa-circle'; }
    text(s) { return fill(s, this.words); }
    beat(say, o) { this.beats.push(Object.assign({ say: this.text(say || ''), snap: this.snap() }, { icon: this.icon }, o)); }

    put(node, key, o) {
      const s = (this.stores[node] = this.stores[node] || new Map());
      s.set(key, Object.assign({ key, icon: this.icon, text: '', until: Infinity, ttl: 0 }, o));
    }
    get(node, key) { return (this.stores[node] && this.stores[node].get(key)) || null; }
    drop(node, key) { if (this.stores[node]) { if (key == null) this.stores[node].clear(); else this.stores[node].delete(key); } }
    old(e) { return this.now >= e.until; }

    snap() {
      const stores = {};
      Object.keys(this.stores).forEach((n) => {
        stores[n] = [...this.stores[n].values()].map((e) => ({ key: e.key, icon: e.icon, text: e.text, note: e.note || '', old: this.old(e), left: e.ttl ? Math.max(0, Math.min(1, (e.until - this.now) / e.ttl)) : null }));
      });
      return { stores, tags: Object.assign({}, this.tags), off: this.off.slice(), meter: this.text(this.meter) };
    }
  }
  return Sim;
});

/* ---- shared/course/art.js ---- */
/** course.art: small line drawings, one per kind of place. All stand on y = 76 of an 80 x 80 box. A course adds its own with add(). */
JB.module('course.art', () => {
  const person = (x, c, s) => '<g transform="translate(' + x + ' ' + (76 - 76 * s) + ') scale(' + s + ')"><path class="' + c + '" d="M-20 76c0-19 7-33 20-33s20 14 20 33z"/><circle class="skin" cx="0" cy="27" r="13"/><path class="hair" d="M-13 27c0-20 26-20 26 0-5-7-19-9-26 0z"/></g>';
  const awning = (x, w, y, c) => { const n = 5, s = w / n; let o = ''; for (let i = 0; i < n; i++) o += '<path class="' + (i % 2 ? 'paper' : c) + '" d="M' + (x + i * s) + ' ' + y + 'h' + s + 'v10a' + s / 2 + ' 5 0 0 1 -' + s + ' 0z"/>'; return o; };
  const rack = [18, 37, 56].map((y) => '<rect class="paper" x="14" y="' + y + '" width="52" height="16" rx="4"/><path class="line" d="M21 ' + (y + 8) + 'h14"/><circle class="led" cx="50" cy="' + (y + 8) + '" r="2.5"/><circle class="led two" cx="58" cy="' + (y + 8) + '" r="2.5"/>').join('');
  const doors = '<g class="doors"><rect class="blue door left" x="14" y="12" width="26" height="60" rx="3"/><rect class="blue door right" x="40" y="12" width="26" height="60" rx="3"/></g><path class="line knob" d="M36 40v7M44 40v7"/>';
  const ART = {
    person: person(40, 'blue', 0.95),
    people: person(17, 'pink', 0.72) + person(63, 'pink', 0.72) + person(40, 'blue', 0.86),
    cupboard: '<path class="line" d="M18 72v4M62 72v4"/><rect class="deep" x="12" y="10" width="56" height="64" rx="5"/><path class="line" d="M14 32h52M14 53h52"/>' + doors,
    shelf: '<rect class="paper" x="12" y="14" width="56" height="62" rx="4"/><path class="line" d="M12 35h56M12 56h56"/><rect class="pink" x="18" y="22" width="13" height="13" rx="2"/><rect class="blue" x="35" y="26" width="9" height="9" rx="2"/><rect class="blue" x="46" y="42" width="15" height="14" rx="2"/><rect class="pink" x="20" y="64" width="20" height="12" rx="2"/>',
    bakery: '<rect class="paper" x="8" y="30" width="64" height="46" rx="3"/><rect class="deep" x="46" y="48" width="17" height="28" rx="2"/><rect class="deep" x="15" y="47" width="24" height="17" rx="2"/><path class="gold" d="M19 60c-2-9 18-9 16 0z"/>' + awning(5, 70, 24, 'pink') + '<path class="smoke" d="M58 20c-4-5 4-7 0-12"/>',
    shop: '<rect class="paper" x="14" y="38" width="52" height="38" rx="3"/><rect class="deep" x="44" y="52" width="14" height="24" rx="2"/><rect class="deep" x="21" y="53" width="17" height="12" rx="2"/>' + awning(11, 58, 32, 'blue'),
    oven: '<rect class="paper" x="10" y="20" width="60" height="56" rx="6"/><path class="deep" d="M20 68V52a20 20 0 0 1 40 0v16z"/><path class="gold flame" d="M40 46c9 8 9 20 0 22-9-2-9-14 0-22z"/><path class="smoke" d="M40 16c-4-5 4-6 0-11"/>',
    note: '<rect class="paper" x="18" y="16" width="44" height="60" rx="4"/><path class="line" d="M27 34h26M27 45h26M27 56h16"/><path class="line pinkline" d="M28 11v10M40 11v10M52 11v10"/>',
    book: '<path class="blue" d="M8 26c12-6 24-5 32 2v48c-8-7-20-8-32-2z"/><path class="paper" d="M72 26c-12-6-24-5-32 2v48c8-7 20-8 32-2z"/><path class="line" d="M48 40c5-3 11-4 17-2M48 51c5-3 11-4 17-2"/>',
    bank: '<path class="pink" d="M40 12L74 32H6z"/><rect class="paper" x="10" y="32" width="60" height="7"/><path class="line pillars" d="M18 42v24M33 42v24M47 42v24M62 42v24"/><rect class="paper" x="6" y="68" width="68" height="8" rx="2"/>',
    browser: '<rect class="paper" x="8" y="18" width="64" height="46" rx="5"/><path class="line" d="M8 29h64"/><circle class="pink" cx="15" cy="23.500" r="2"/><circle class="gold" cx="22" cy="23.500" r="2"/><rect class="blue" x="15" y="35" width="26" height="22" rx="2"/><path class="line" d="M48 38h17M48 46h17M48 54h10"/><path class="line" d="M2 72h76"/>',
    cache: '<path class="line" d="M28 14V8M40 14V8M52 14V8M28 76v-6M40 76v-6M52 76v-6"/><rect class="paper" x="12" y="14" width="56" height="56" rx="9"/><path class="gold bolt" d="M44 21L25 45h13l-3 18 20-25H42z"/>',
    cdn: '<circle class="paper" cx="40" cy="44" r="31"/><path class="line" d="M9 44h62M40 13c-20 18-20 44 0 62M40 13c20 18 20 44 0 62M15 27h50M15 61h50"/><circle class="pink pin" cx="27" cy="27" r="4"/><circle class="pink pin two" cx="55" cy="44" r="4"/><circle class="pink pin" cx="33" cy="61" r="4"/>',
    server: rack,
    db: '<path class="blue" d="M12 22v42c0 16 56 16 56 0V22z"/><ellipse class="paper" cx="40" cy="22" rx="28" ry="10"/><path class="line" d="M12 37c0 15 56 15 56 0M12 51c0 15 56 15 56 0"/>',
  };
  return { person, add: (more) => Object.assign(ART, more), svg: (name) => '<svg viewBox="0 0 80 80" aria-hidden="true" class="art-' + name + '">' + ART[name] + '</svg>', has: (name) => name in ART };
});

/* ---- shared/course/art-likes.js ---- */
/** Drawings for the examples a visitor can choose (sports, movies, music, games). Same 80 x 80 box as course.art. */
JB.module('course.artLikes', (JB) => {
  const art = JB.require('course.art');
  const awning = (c) => [0, 1, 2, 3, 4].map((i) => '<path class="' + (i % 2 ? 'paper' : c) + '" d="M' + (8 + i * 12.8) + ' 30h12.8v9a6.4 5 0 0 1-12.8 0z"/>').join('');
  const shop = (c, sign) => '<rect class="paper" x="12" y="36" width="56" height="40" rx="3"/><rect class="deep" x="48" y="52" width="13" height="24" rx="2"/><rect class="deep" x="18" y="51" width="24" height="16" rx="2"/>' + awning(c) + sign;
  const disc = (x, y, r) => '<circle class="hair" cx="' + x + '" cy="' + y + '" r="' + r + '"/><circle class="gold" cx="' + x + '" cy="' + y + '" r="' + r * 0.36 + '"/>';
  const tv = (x, y, w, h, c) => '<rect class="paper" x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/><path class="' + c + '" d="M' + (x - 4) + ' ' + (y + h / 2 - 5) + 'l9 5-9 5z"/><path class="line" d="M' + (x - 6) + ' 76h12M' + x + ' ' + (y + h) + 'V76"/>';
  const amp = (x, y, w) => '<rect class="blue" x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + (76 - y) + '" rx="3"/><circle class="paper" cx="' + x + '" cy="' + (y + 9) + '" r="4"/><circle class="paper" cx="' + x + '" cy="' + (76 - w * 0.55) + '" r="' + w * 0.36 + '"/>';
  art.add({
    friend: art.person(40, 'pink', 0.95),
    doctor: art.person(40, 'paper', 0.98) + '<path class="pink" d="M37 53h6v5h5v6h-5v5h-6v-5h-5v-6h5z"/>',
    board: '<rect class="blue" x="15" y="16" width="50" height="60" rx="6"/><rect class="paper" x="21" y="26" width="38" height="44" rx="2"/><rect class="gold" x="29" y="10" width="22" height="13" rx="4"/><path class="line" d="M28 38h24M28 48h24M28 58h15"/>',
    stadium: '<path class="line" d="M13 40V14M67 40V14"/><rect class="gold" x="6" y="8" width="14" height="9" rx="2"/><rect class="gold" x="60" y="8" width="14" height="9" rx="2"/><path class="paper" d="M4 40c0-14 72-14 72 0l-6 36H10z"/><ellipse class="blue" cx="40" cy="41" rx="28" ry="7"/><path class="line" d="M22 54v16M40 56v18M58 54v16"/>',
    pitch: '<path class="blue" d="M16 40h48l12 36H4z"/><path class="line" d="M40 40v36M10 58h60"/><path class="line" d="M28 40V20h24v20M28 28h24M36 20v20M44 20v20"/>',
    cinema: '<rect class="paper" x="10" y="26" width="60" height="50" rx="3"/><path class="pink" d="M5 30h70v13H5z"/><path class="line" d="M13 36.500h54"/><rect class="deep" x="31" y="52" width="18" height="24" rx="2"/><path class="line" d="M40 52v24"/><path class="gold" d="M40 4l3.500 7 7.500 1-5.500 5.300 1.300 7.500L40 21.200l-6.800 3.600 1.300-7.500L29 12l7.500-1z"/>',
    hall: '<rect class="deep" x="8" y="14" width="64" height="62" rx="4"/><path class="pink" d="M8 18a4 4 0 0 1 4-4h56a4 4 0 0 1 4 4v7c-10 7-22 2-32 2s-22 5-32-2z"/><path class="pink" d="M8 24h10c2 18-2 32-10 40zM72 24H62c-2 18 2 32 10 40z"/><path class="paper" d="M8 64h64v12H8z"/><circle class="gold" cx="40" cy="38" r="5"/><path class="line" d="M40 43v21M34 64h12"/>',
    arcade: shop('blue', '<rect class="gold" x="22" y="10" width="36" height="17" rx="8.500"/><path class="line" d="M32 14.500v8M28 18.500h8"/><circle class="pink" cx="49" cy="18.500" r="2.500"/>'),
    records: shop('pink', disc(40, 17, 12)),
    sportshop: shop('blue', '<path class="gold" d="M28 10l7-4c2 4 8 4 10 0l7 4 4 8-7 3v7H31v-7l-7-3z"/>'),
    screen: '<path class="line" d="M28 76h24M40 62v14"/><rect class="paper" x="7" y="16" width="66" height="46" rx="5"/><rect class="blue" x="14" y="23" width="52" height="32" rx="2"/><path class="gold" d="M34 30l15 9-15 9z"/>',
    screens: tv(15, 44, 24, 20, 'pink') + tv(65, 44, 24, 20, 'pink') + tv(40, 26, 30, 26, 'blue'),
    amps: amp(14, 42, 22) + amp(66, 42, 22) + amp(40, 24, 26),
    crate: disc(29, 36, 17) + disc(50, 33, 17) + '<rect class="gold" x="9" y="42" width="62" height="34" rx="3"/><path class="line" d="M9 53h62M9 65h62M32 47h16"/>',
    backpack: '<path class="line" d="M29 18c0-14 22-14 22 0"/><path class="pink" d="M15 38c0-32 50-32 50 0v33a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5z"/><rect class="paper" x="23" y="46" width="34" height="23" rx="4"/><path class="line" d="M23 55h34M40 52v7"/><path class="line" d="M26 32h28"/>',
    chest: '<path class="gold" d="M10 44c0-26 60-26 60 0z"/><rect class="gold" x="10" y="44" width="60" height="32" rx="3"/><path class="line" d="M10 44h60M22 27v49M58 27v49"/><rect class="paper" x="33" y="39" width="14" height="14" rx="3"/><path class="line" d="M40 45v3"/>',
    village: '<rect class="paper" x="5" y="50" width="28" height="26" rx="2"/><path class="pink" d="M19 32l18 18H1z"/><rect class="deep" x="15" y="60" width="9" height="16"/><rect class="paper" x="47" y="50" width="28" height="26" rx="2"/><path class="pink" d="M61 32l18 18H43z"/><rect class="deep" x="57" y="60" width="9" height="16"/><rect class="paper" x="31" y="28" width="18" height="48" rx="2"/><path class="blue" d="M40 6l13 22H27z"/><rect class="gold" x="37" y="37" width="6" height="8"/>',
    disk: '<path class="blue" d="M12 18a5 5 0 0 1 5-5h38l13 13v45a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5z"/><rect class="paper" x="24" y="13" width="26" height="19" rx="2"/><rect class="deep" x="40" y="16" width="6" height="12"/><rect class="paper" x="21" y="44" width="38" height="32" rx="2"/><path class="line" d="M28 54h24M28 63h16"/>',
  });
  return art;
});

/* ---- shared/course/stage/places.js ---- */
/** The places and what they hold. */
JB.module('course.parts.StagePlaces', (JB) => {
  const Component = JB.require('core.Component');

  const X = { 3: [11, 37, 87], 4: [10, 37, 63, 89], 5: [8, 28, 49, 71, 92] };

  class StagePlaces extends Component {
    /** nodes: [[art, name], …]. opts: spaces (empty slots to draw), holds (nodes with a shelf), empty (its text when bare), talks (room for thought bubbles). */
    setNodes(nodes, opts) {
      this.stop();
      const o = opts || {}, xs = X[nodes.length], esc = JB.dom.esc;
      const holds = o.holds || nodes.map((n, i) => i).slice(1, -1);
      this.spaces = o.spaces || 0;
      this.scene.classList.toggle('talks', !!o.talks);
      this.scene.classList.toggle('bare', !holds.length);
      this.scene.classList.toggle('roomy', this.spaces > 3);
      this.scene.style.setProperty('--n', nodes.length);
      this.scene.innerHTML = '<div class="cx-meter"></div><div class="cx-road"></div>' + nodes.map(([art, name], i) =>
        '<div class="cx-node" style="--x:' + xs[i] + '%;--i:' + i + '"><div class="cx-tag"></div><div class="cx-art">' + JB.course.art.svg(art) + '</div><b>' + esc(name) + '</b>' +
        (holds.includes(i) ? '<ul class="cx-shelf" role="list" data-empty="' + esc(o.empty == null ? 'empty' : o.empty) + '"></ul>' : '') + '</div>').join('');
      this.nodes = JB.dom.qsa('.cx-node', this.scene);
      this.say(''); this.trips.innerHTML = '';
    }

    say(text) {
      if (this.caption.textContent === text) return;
      this.caption.textContent = text;
      JB.dom.replay(this.caption, 'cx-say');
    }

    /** Paint a snapshot; slots that come and go are animated. */
    apply(snap) {
      const esc = JB.dom.esc;
      this.nodes.forEach((node, i) => {
        node.classList.toggle('off', snap.off.includes(i));
        const tag = node.querySelector('.cx-tag'), raw = snap.tags[i] || '', text = raw.think || raw;
        if (tag.textContent !== text) { tag.textContent = text; tag.classList.toggle('think', !!raw.think); if (text) JB.dom.replay(tag, 'pop'); }
        const shelf = node.querySelector('.cx-shelf');
        if (!shelf) return;
        const items = snap.stores[i] || [], keep = new Set(items.map((s) => s.key));
        JB.dom.qsa('li[data-key]:not(.out)', shelf).forEach((li) => { if (!keep.has(li.dataset.key)) { li.classList.add('out'); li.removeAttribute('data-key'); setTimeout(() => li.remove(), 260); } });
        shelf.classList.toggle('small', items.length > 3 && !items[0].icon);
        items.forEach((s) => {
          let li = JB.dom.qsa('li[data-key]', shelf).find((x) => x.dataset.key === s.key);
          if (!li) { li = JB.dom.h('li', { class: 'in', dataset: { key: s.key } }); shelf.insertBefore(li, shelf.querySelector('.space')); }
          const html = '<span class="ring">' + (s.icon ? '<i class="fa-solid ' + s.icon + '" aria-hidden="true"></i>' : '') + (s.text ? '<em>' + esc(s.text) + '</em>' : '') + '</span>' + (s.note ? '<small>' + esc(s.note) + '</small>' : s.old ? '<small>too old</small>' : '');
          if (li.dataset.html !== html) { li.innerHTML = html; li.dataset.html = html; }
          li.classList.toggle('old', s.old); li.classList.toggle('timed', s.left != null); li.classList.toggle('marked', !!s.note);
          li.style.setProperty('--left', s.left == null ? 1 : s.left);
        });
        JB.dom.qsa('.space', shelf).forEach((x) => x.remove());
        for (let k = items.length; k < this.spaces; k++) shelf.append(JB.dom.h('li', { class: 'space' }));
        node.classList.toggle('empty', !items.length && !this.spaces);
      });
      const meter = this.scene.querySelector('.cx-meter');
      if (meter.textContent !== snap.meter) { meter.textContent = snap.meter; if (snap.meter) JB.dom.replay(meter, 'pop'); }
    }

    addTrip(r) {
      if (r.mark) {
        this.trips.append(JB.dom.h('li', { class: 'mark' + (r.ok ? '' : ' wrong') }, JB.dom.h('b', { class: 'fa-solid ' + (r.ok ? 'fa-circle-check' : 'fa-circle-xmark'), 'aria-hidden': 'true' }), JB.dom.h('span', null, r.label)));
        while (this.trips.children.length > (window.innerWidth < 600 ? 2 : 4)) this.trips.firstChild.remove();
        return;
      }
      const li = JB.dom.h('li', { class: (r.fast ? 'fast' : 'slow') + (r.ok ? '' : ' wrong') }, JB.dom.h('i', { 'aria-hidden': 'true' }), JB.dom.h('span', null, r.label + (r.ok ? '' : ', ' + (r.problem || 'wrong'))));
      this.trips.append(li);
      while (this.trips.children.length > (window.innerWidth < 600 ? 3 : 5)) this.trips.firstChild.remove();
    }

    land(beat) {
      if (!beat.land) return;
      if (beat.moves) { beat.moves.forEach(([, to]) => JB.dom.replay(this.nodes[to], 'land-' + beat.land)); return; }
      const node = this.nodes[beat.at != null ? beat.at : beat.move ? beat.move[1] : 1];
      JB.dom.replay(node, 'land-' + beat.land);
    }

    centre(i) {
      const a = this.nodes[i].querySelector('.cx-art').getBoundingClientRect(), s = this.scene.getBoundingClientRect();
      return { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2 };
    }
  }

  return StagePlaces;
});

/* ---- shared/course/stage/travel.js ---- */
/** Things on the road. */
JB.module('course.parts.StageTravel', (JB) => {
  const StagePlaces = JB.require('course.parts.StagePlaces');

  const CARRY = { ask: 'fa-magnifying-glass', note: 'fa-comment-dots', bin: 'fa-trash-can', box: 'fa-box', say: 'fa-comment', act: 'fa-hand-pointer', done: 'fa-check', bad: 'fa-xmark', job: 'fa-briefcase', link: 'fa-link' };
  const CROWD = 14; // most tokens drawn for one trip

  class StageTravel extends StagePlaces {
    /** Everything a beat leaves behind, without the movement. */
    settle(beat) { this.apply(beat.snap); this.land(beat); if (beat.result) this.addTrip(beat.result); }

    wait(ms) { return new Promise((r) => { this.timers.add(setTimeout(r, ms)); }); }

    async travel(beat) {
      const [from, to] = beat.move, a = this.centre(from), b = this.centre(to);
      this.nodes[from].classList.add('open');
      if (JB.dom.prefersReducedMotion()) { await this.wait(200); this.nodes[from].classList.remove('open'); return; }
      const width = this.scene.clientWidth, dist = Math.abs(b.x - a.x) / width;
      const total = beat.n || 1, count = Math.min(total, CROWD), duration = 260 + 1350 * dist;
      const icon = beat.carry === 'item' ? beat.icon : CARRY[beat.carry] || beat.icon;
      const runs = [];
      for (let k = 0; k < count; k++) {
        const el = JB.dom.h('div', { class: 'cx-token ' + beat.carry + (count > 4 ? ' many' : '') }, JB.dom.h('i', { class: 'fa-solid ' + icon, 'aria-hidden': 'true' }));
        if (k === 0 && total > 1) el.append(JB.dom.h('span', null, String(total)));
        this.scene.append(el); this.moving.push(el);
        const spread = count > 1 ? ((k * 7) % count) / count - 0.5 : 0, lift = Math.min(74, 26 + dist * 90) + spread * 44;
        const frames = Array.from({ length: 13 }, (_, i) => {
          const u = i / 12, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          return { transform: 'translate(' + (a.x + (b.x - a.x) * e) + 'px,' + (a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * lift + spread * 16) + 'px) translate(-50%,-50%) scale(' + (0.35 + 0.65 * Math.min(1, Math.min(u, 1 - u) * 7)) + ')', opacity: u === 0 || u === 1 ? 0 : 1 };
        });
        runs.push(el.animate(frames, { duration, delay: k * 34, fill: 'both' }).finished.catch(() => {}).then(() => el.remove()));
      }
      // A timer, not the animation, moves the story on: it also works when frames are throttled.
      await Promise.race([Promise.all(runs), this.wait(duration + count * 34 + 80)]);
      this.nodes[from].classList.remove('open');
    }
  }

  return StageTravel;
});

/* ---- shared/course/stage.js ---- */
/**
 * course.Stage: draws one lesson picture and plays beats from the Sim. Places stand on
 * a road, near ones close together and the source far away, so distance reads as
 * waiting time. Starting a new play always finishes the previous one first.
 */
JB.module('course.Stage', (JB) => {
  const StageTravel = JB.require('course.parts.StageTravel');

  class Stage extends StageTravel {
    init() {
      const h = JB.dom.h;
      this.el.classList.add('cx-stagebox');
      this.scene = h('div', { class: 'cx-scene' });
      this.caption = h('p', { class: 'cx-caption', 'aria-live': 'polite' });
      this.trips = h('ol', { class: 'cx-trips', role: 'list', 'aria-label': 'Latest results' });
      this.el.append(this.scene, this.caption, this.trips);
      this.token = 0; this.pending = null; this.moving = []; this.timers = new Set();
      this.addCleanup(() => this.stop());
    }

    /** Play beats in order. `pace` 1 is reading speed; smaller is quicker. Resolves false if interrupted. */
    async play(beats, pace) {
      this.finish();
      const run = ++this.token;
      this.pending = beats.slice();
      this.el.classList.add('playing');
      while (this.pending && this.pending.length) {
        const b = this.pending[0];
        if (b.say) this.say(b.say);
        if (b.wrong) JB.dom.replay(this.scene, 'shake');
        if (b.moves) await Promise.all(b.moves.map((move) => this.travel(Object.assign({}, b, { move }))));
        else if (b.move) await this.travel(b);
        if (run !== this.token) return false;
        this.pending.shift();
        this.settle(b);
        const words = b.say ? b.say.split(' ').length : 0;
        await this.wait((b.say ? 350 + words * 130 : 150) * (pace || 1));
        if (run !== this.token) return false;
      }
      this.pending = null;
      this.el.classList.remove('playing');
      return true;
    }

    /** Jump to the end of whatever is playing. */
    finish() {
      const rest = this.pending;
      this.stop();
      if (rest) rest.forEach((b) => { this.apply(b.snap); if (b.result) this.addTrip(b.result); });
    }

    stop() {
      this.token++;
      this.timers.forEach(clearTimeout); this.timers.clear();
      this.pending = null;
      (this.moving || []).splice(0).forEach((m) => m.remove());
      if (this.nodes) this.nodes.forEach((n) => n.classList.remove('open'));
      this.el.classList.remove('playing');
    }
  }
  return Stage;
});

/* ---- shared/course/player/kit.js ---- */
/** Shared by the parts of player.js. */
JB.module('course.parts.PlayerKit', (JB) => {
  const esc = (s) => JB.dom.esc(s);

  return { esc };
});

/* ---- shared/course/player/steps.js ---- */
/** Moving through the steps. */
JB.module('course.parts.PlayerSteps', (JB) => {
  const Component = JB.require('core.Component');

  class PlayerSteps extends Component {
    go(dir) {
      if (dir > 0 && this.next.disabled) return;
      const to = this.step + dir;
      this.emit(to < 0 ? 'exit' : to >= this.opts.lesson.steps.length ? 'finish' : 'step', to);
    }

    leave() { if (this.part) { this.part.destroy(); this.part = null; } }

    show(step) {
      if (step === this.step) return;
      const { lesson } = this.opts, back = step < this.step, first = this.step < 0;
      this.leave();
      this.step = step;
      const kind = lesson.steps[step];
      JB.dom.qsa('.cx-segs li', this.el).forEach((li, i) => { li.classList.toggle('past', i < step); li.classList.toggle('now', i === step); if (i === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      this.body.className = 'cx-step is-' + kind;
      this.setNext('Continue', true);
      this.prev.hidden = step === 0;
      this['_' + kind](lesson);
      JB.dom.replay(this.body, back ? 'from-left' : 'from-right');
      const h = this.body.querySelector('h1');
      h.id = 'cx-h'; h.tabIndex = -1;
      if (!first) h.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }

    setNext(label, ready, primary) {
      this.next.textContent = label;
      this.next.disabled = !ready;
      this.next.classList.toggle('primary', primary !== false);
    }

    stage(view) {
      const { lesson, course } = this.opts;
      const box = JB.dom.h('div');
      this.body.append(box);
      this.part = new JB.course.Stage(box).mount();
      this.part.setNodes(lesson.nodes[view], lesson);
      this.sim = new course.Sim(lesson, view);
      this.part.apply(this.sim.snap());
      return this.part;
    }
  }

  return PlayerSteps;
});

/* ---- shared/course/player/story.js ---- */
/** Watch and recap. */
JB.module('course.parts.PlayerStory', (JB) => {
  const { esc } = JB.require('course.parts.PlayerKit');
  const PlayerSteps = JB.require('course.parts.PlayerSteps');

  class PlayerStory extends PlayerSteps {
    _story(l) {
      this.body.innerHTML = '<h1>' + esc(l.title) + '</h1><p class="cx-lead">' + esc(l.story) + '</p>';
      const stage = this.stage('story');
      const again = JB.dom.h('button', { type: 'button', class: 'jb-btn sm ghost cx-again' }, JB.dom.h('i', { class: 'fa-solid fa-rotate-left', 'aria-hidden': 'true' }), ' Play again');
      this.body.append(again);
      const run = async () => {
        const sim = this.sim;
        stage.stop(); stage.trips.innerHTML = '';
        if (l.modes) sim.setMode((l.demo[0].mode) || l.modes[l.modes.length - 1][0]);
        sim.reset(); stage.apply(sim.snap()); stage.say('');
        const id = (this.runId = (this.runId || 0) + 1);
        await new Promise((r) => setTimeout(r, 700));
        for (const d of l.demo) {
          if (this.runId !== id || this.part !== stage) return;
          if (d.mode) {
            sim.setMode(d.mode);
            if (!d.say) { stage.apply(sim.snap()); continue; }
            if (!(await stage.play([{ say: d.say, snap: sim.snap() }], 1.3))) return;
          } else if (!(await stage.play(sim.act(d).beats, 1))) return;
        }
      };
      again.addEventListener('click', run);
      run();
      this.setNext('Try it yourself', true);
    }

    goalHTML(l) { return '<p class="cx-goal"><i class="fa-regular fa-circle" aria-hidden="true"></i><span><b>Your goal:</b> ' + esc(l.goal) + '</span></p>'; }

    _recap(l) {
      const more = (title, inner) => '<details><summary>' + title + '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i></summary>' + inner + '</details>';
      this.body.innerHTML = '<svg class="cx-tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg><h1>' + esc(l.recap) + '</h1>' +
        '<p class="cx-term">Engineers call this <b>' + esc(l.term) + '</b></p>' +
        '<div class="cx-more">' + more('See it in code', '<pre><code>' + esc(l.code) + '</code></pre>') + l.tips.map(([who, tip]) => more(who, '<p>' + esc(tip) + '</p>')).join('') + '</div>';
      this.setNext(this.opts.nextLabel, true);
      this.emit('done', l.id);
    }
  }

  return PlayerStory;
});

/* ---- shared/course/player/try.js ---- */
/** Try it and check. */
JB.module('course.parts.PlayerTry', (JB) => {
  const { esc } = JB.require('course.parts.PlayerKit');
  const PlayerStory = JB.require('course.parts.PlayerStory');

  class PlayerTry extends PlayerStory {
    reach() {
      const g = this.body.querySelector('.cx-goal');
      if (!g || g.classList.contains('met')) return;
      g.classList.add('met');
      g.querySelector('i').className = 'fa-solid fa-circle-check';
      g.querySelector('b').textContent = 'You did it:';
      g.setAttribute('role', 'status');
      this.reached.add('try');
      this.setNext('Continue', true);
      JB.dom.replay(this.next, 'cx-nudge');
    }

    _try(l) {
      this.body.innerHTML = '<h1>' + esc(l.title) + '</h1><p class="cx-lead">' + esc(l.try) + '</p>' + this.goalHTML(l);
      this.setNext('Skip for now', true, false);
      if (l.live) {
        const box = JB.dom.h('div', { class: 'cx-liveview' });
        this.body.append(box);
        this.part = new this.opts.course.Live(box).mount();
        this.part.on('goal', () => this.reach());
      } else {
        const stage = this.stage('real'), sim = this.sim;
        if (l.modes) {
          const seg = JB.dom.h('div', { class: 'jb-seg cx-modes', role: 'group', 'aria-label': 'Choose how it works', html: l.modes.map(([v, t]) => '<button type="button" data-mode="' + v + '" aria-pressed="' + (v === sim.mode) + '">' + esc(t) + '</button>').join('') });
          stage.el.before(seg);
          seg.addEventListener('click', (e) => {
            const b = e.target.closest('button'); if (!b) return;
            stage.finish(); sim.setMode(b.dataset.mode);
            if (!l.keep) stage.trips.innerHTML = '';
            stage.apply(sim.snap()); stage.say('');
            JB.dom.qsa('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          });
        }
        const row = JB.dom.h('div', { class: 'cx-actions', html: l.actions.map(([id, t, icon]) => '<button type="button" class="jb-btn" data-act="' + id + '"><i class="fa-solid ' + icon + '" aria-hidden="true"></i> ' + esc(t) + '</button>').join('') });
        stage.el.after(row);
        row.addEventListener('click', async (e) => {
          const b = e.target.closest('button'); if (!b) return;
          const r = sim.act(b.dataset.act);
          await stage.play(r.beats, 0.75);
          if (r.done && this.part === stage) this.reach();
        });
      }
      if (this.reached.has('try')) this.reach();
    }

    _check(l) {
      this.body.innerHTML = '<h1>' + esc(l.ask) + '</h1><div class="cx-options">' + l.options.map((o, i) => '<button type="button" data-i="' + i + '"><kbd class="jb-kbd">' + (i + 1) + '</kbd><span>' + esc(o) + '</span><i aria-hidden="true"></i></button>').join('') + '</div><p class="cx-why" role="status"></p>';
      const why = this.body.querySelector('.cx-why');
      this.setNext('Continue', false);
      this.answer = (i) => {
        const b = this.body.querySelector('[data-i="' + i + '"]');
        if (!b || b.disabled) return;
        const right = i === l.answer;
        b.classList.add(right ? 'right' : 'wrong');
        b.querySelector('i').className = 'fa-solid ' + (right ? 'fa-check' : 'fa-xmark');
        if (!right) { b.disabled = true; why.textContent = 'Not quite. Have another go.'; JB.dom.replay(b, 'shake'); return; }
        JB.dom.qsa('.cx-options button', this.body).forEach((x) => { x.disabled = true; });
        why.textContent = 'That’s right. ' + l.why; why.classList.add('good');
        this.reached.add('check');
        this.setNext('Continue', true);
        this.next.focus({ preventScroll: true });
      };
      this.body.querySelector('.cx-options').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) this.answer(Number(b.dataset.i)); });
      if (this.reached.has('check')) this.answer(l.answer);
    }
  }

  return PlayerTry;
});

/* ---- shared/course/player.js ---- */
/** course.Player: one lesson, one step on screen at a time. Emits 'done' when the recap is reached. */
JB.module('course.Player', (JB) => {
  const { esc } = JB.require('course.parts.PlayerKit');
  const PlayerTry = JB.require('course.parts.PlayerTry');

  const NAMES = { story: 'Picture it', try: 'Try it', check: 'Check', recap: 'Recap' };

  class Player extends PlayerTry {
    init() {
      const { lesson } = this.opts;
      this.step = -1; this.reached = new Set();
      this.el.innerHTML = '<div class="cx-top"><a class="cx-back" href="#course"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> All lessons</a>' +
        '<ol class="cx-segs" role="list">' + lesson.steps.map((s) => '<li><span>' + NAMES[s] + '</span></li>').join('') + '</ol><span class="cx-where">' + esc(this.opts.where) + '</span></div>' +
        '<section class="cx-step" aria-labelledby="cx-h"></section>' +
        '<div class="cx-foot"><button type="button" class="jb-btn ghost" data-go="-1">Back</button><button type="button" class="jb-btn lg" data-go="1"></button></div>';
      this.body = this.el.querySelector('.cx-step');
      this.next = this.el.querySelector('[data-go="1"]');
      this.prev = this.el.querySelector('[data-go="-1"]');
      this.listen(this.el, 'click', (e) => { const b = e.target.closest('[data-go]'); if (b) this.go(Number(b.dataset.go)); });
      this.addCleanup(() => this.leave());
    }
  }
  return Player;
});

/* ---- shared/course/app/likes.js ---- */
/** What the visitor likes: asked on the course page, changed there or in any lesson, and shared by all courses. */
JB.module('course.parts.AppLikes', (JB) => {
  const { LIST, fill } = JB.require('course.likes');

  class CourseAppLikes {
    constructor(course) { this.course = course; this.memory = new JB.core.Store('jb.courses'); this.wear(this.memory.get('like')); }

    /** Teach with these examples from now on. */
    wear(id) {
      const { wear, likes } = this.course.lessons;
      this.like = likes[id] ? id : LIST[0].id;
      Object.assign(this, wear(this.like));
      this.words = (text) => fill(text, likes[this.like]);
    }

    choose(id) { this.wear(id); this.memory.set('like', this.like); }

    /* ---------- course page ---------- */
    likesHTML() {
      return '<fieldset class="cx-likes"><legend>What do you like? We’ll teach with it.</legend>' + LIST.map((x) =>
        '<label><input class="jb-sr" type="radio" name="cx-like" value="' + x.id + '"' + (x.id === this.like ? ' checked' : '') + '><span><i class="fa-solid ' + x.icon + '" aria-hidden="true"></i> ' + this.esc(x.name) + '</span></label>').join('') + '</fieldset>';
    }

    /** Only what the choice changes is drawn again, so the choice keeps its focus. */
    askLikes(box, redraw) { box.addEventListener('change', (e) => { this.choose(e.target.value); redraw(); }); }

    /* ---------- lesson ---------- */
    likePicker() {
      const { h } = JB.dom;
      const select = h('select', { id: 'cx-like' }, ...LIST.map((x) => h('option', { value: x.id }, x.name)));
      select.value = this.like;
      select.addEventListener('change', () => {
        const old = this.player, l = old.opts.lesson;
        this.choose(select.value);
        this.openLesson(this.byId(l.id), old.step + 1, old.reached); // the same step, with what was already reached
        this.qs('#cx-like').focus({ preventScroll: true });
      });
      return h('label', { class: 'cx-like', for: 'cx-like', title: 'Change the examples' }, h('span', null, 'Examples'), h('i', { class: 'fa-solid ' + LIST.find((x) => x.id === this.like).icon, 'aria-hidden': 'true' }), select);
    }
  }

  return CourseAppLikes;
});

/* ---- shared/course/app/home.js ---- */
/** The course page. */
JB.module('course.parts.AppHome', (JB) => {
  const CourseAppLikes = JB.require('course.parts.AppLikes');

  class CourseAppHome extends CourseAppLikes {
    nextOpen() { return this.list.find((l) => !this.done.has(l.id)) || null; }

    isDone(level) { return this.inLevel(level).every((l) => this.done.has(l.id)); }

    /* ---------- course page ---------- */
    home() {
      this.close();
      const next = this.nextOpen(), started = this.done.size > 0;
      this.root.innerHTML = '<div class="cx-home"><section class="cx-hero"><div><h1>' + this.esc(this.course.title) + '</h1>' +
        '<p class="cx-intro">' + this.esc(this.words(this.course.intro)) + '</p>' + this.likesHTML() +
        '<a class="jb-btn primary lg" href="#' + (next || this.list[0]).id + '">' + (next ? (started ? 'Continue: ' + this.esc(next.title) : 'Start the first lesson') : 'Start again') + '</a>' +
        '<p class="cx-progress"><span class="jb-meter" style="--v:0%"><i></i></span>' + (started ? this.done.size + ' of ' + this.list.length + ' lessons done' : this.list.length + ' short lessons, no experience needed') + '</p></div><div class="cx-demo"></div></section>' +
        this.LEVELS.map((lv, n) => {
          const lessons = this.inLevel(n);
          return '<section class="cx-level' + (this.isDone(n) ? ' complete' : '') + '" aria-labelledby="lv-' + lv.id + '"><header><h2 id="lv-' + lv.id + '">' + lv.name + '</h2><p>' + this.esc(lv.about) + '</p></header>' +
            '<ol class="cx-stops" role="list" style="--n:' + lessons.length + '">' + lessons.map((l) =>
              '<li class="' + (this.done.has(l.id) ? 'done' : '') + (l === next ? ' next' : '') + '"><a href="#' + l.id + '"><span class="dot"><i class="fa-solid fa-check" aria-hidden="true"></i></span><b>' + this.esc(l.title) + '</b>' + (this.done.has(l.id) ? '<span class="jb-sr"> (done)</span>' : '') + '</a></li>').join('') + '</ol></section>';
        }).join('') + '</div>';
      requestAnimationFrame(() => { const m = this.qs('.cx-progress .jb-meter'); if (m) m.style.setProperty('--v', (this.done.size / this.list.length) * 100 + '%'); });
      this.demo(this.qs('.cx-demo'));
      this.askLikes(this.qs('.cx-likes'), () => this.retell());
      document.title = this.pageTitle;
    }

    /** Another like was chosen: the introduction, the titles and the picture change, the rest stays. */
    retell() {
      this.qs('.cx-intro').textContent = this.words(this.course.intro);
      this.list.forEach((l) => { this.qs('.cx-stops a[href="#' + l.id + '"] b').textContent = l.title; });
      const next = this.nextOpen(), start = this.qs('.cx-hero .jb-btn');
      if (next && this.done.size) start.textContent = 'Continue: ' + next.title;
      this.close();
      const box = this.qs('.cx-demo'), fresh = box.cloneNode(false);
      fresh.className = 'cx-demo';
      box.replaceWith(fresh);
      this.demo(fresh);
    }

    /** The first lesson’s picture, played once as an invitation. */
    async demo(box) {
      const l = this.list[0], { say, mode, actions } = this.course.hello, sim = new this.course.Sim(l, 'story', mode);
      const stage = this.hero = new this.M.Stage(box).mount();
      stage.setNodes(l.nodes.story, l); stage.apply(sim.snap()); stage.say(this.words(say));
      await new Promise((r) => setTimeout(r, 1100));
      for (const a of actions) if (this.hero !== stage || !(await stage.play(sim.act(a).beats, 1))) return;
    }

    close() {
      if (this.player) { this.player.destroy(); this.player = null; }
      if (this.hero) { const s = this.hero; this.hero = null; s.destroy(); }
    }
  }

  return CourseAppHome;
});

/* ---- shared/course/app/lesson.js ---- */
/** A lesson, and finishing it. */
JB.module('course.parts.AppLesson', (JB) => {
  const CourseAppHome = JB.require('course.parts.AppHome');

  class CourseAppLesson extends CourseAppHome {
    /* ---------- lesson ---------- */
    openLesson(l, step, reached) {
      if (!this.player || this.player.opts.lesson !== l) {
        this.close();
        this.root.innerHTML = '<div class="cx-player"></div>';
        const peers = this.inLevel(l.level), after = this.list[this.list.indexOf(l) + 1];
        this.player = new this.M.Player(this.root.firstChild, { lesson: l, course: this.course, where: this.LEVELS[l.level].name + ' ' + (peers.indexOf(l) + 1) + ' of ' + peers.length, nextLabel: after ? 'Next: ' + after.title : 'Finish the course' });
        this.player.on('step', (n) => { location.hash = l.id + '/' + (n + 1); });
        this.player.on('exit', () => { location.hash = 'course'; });
        this.player.on('finish', () => { location.hash = after ? after.id : 'course'; });
        this.player.on('done', ((...a) => this.finished(...a)));
        this.player.mount();
        if (reached) this.player.reached = reached;
        this.qs('.cx-where').append(this.likePicker());
        document.title = l.title + ' | ' + this.course.name + ' | Jothibasu';
      }
      this.player.show(Math.min(Math.max(1, step || 1), l.steps.length) - 1);
    }

    finished(id) {
      if (this.done.has(id)) return;
      const level = this.byId(id).level;
      this.done.add(id);
      this.store.set('done', [...this.done]);
      if (!this.isDone(level)) return;
      const all = this.done.size === this.list.length;
      this.confetti();
      this.qs('.cx-step').append(this.h('p', { class: 'cx-won', role: 'status' }, all ? 'You finished the whole course.' : this.LEVELS[level].name + ' level complete.' + (this.LEVELS[level + 1] ? ' ' + this.LEVELS[level + 1].name + ' is next.' : '')));
    }

    confetti() {
      if (JB.dom.prefersReducedMotion()) return;
      const box = this.h('div', { class: 'cx-confetti', 'aria-hidden': 'true' });
      document.body.append(box);
      for (let i = 0; i < 44; i++) {
        const p = this.h('i', { style: { background: 'var(--jb-' + ['blue', 'pink', 'success', 'warning'][i % 4] + ')', left: '50%', top: '34%' } });
        box.append(p);
        const a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 320;
        p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r * 0.6 - 80) + 'px) rotate(300deg)', opacity: 1, offset: 0.5 }, { transform: 'translate(' + Math.cos(a) * r * 1.15 + 'px,' + (Math.sin(a) * r * 0.6 + 340) + 'px) rotate(700deg)', opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'both' });
      }
      setTimeout(() => box.remove(), 2600);
    }
  }

  return CourseAppLesson;
});

/* ---- shared/course/app.js ---- */
/**
 * course.start(course): runs a whole course in #main. Routes between the course
 * page (#course) and a lesson step (#hit/2), and remembers finished lessons.
 *   { key, name, title, intro, lessons: { LEVELS, likes, wear, … }, Sim, Live, hello: { say, mode, actions } }
 * `intro` and `hello.say` may use the {start} and {want} of a like. See docs/courses.md.
 */
JB.module('course.start', (JB) => {
  const CourseAppLesson = JB.require('course.parts.AppLesson');

  function start(course) { return new CourseApp(course).run(); }

  /** The course page, its lessons and the way between them. */
  class CourseApp extends CourseAppLesson {
    run() {
      const { qs, h, esc } = JB.dom;
      Object.assign(this, { qs, h, esc });
      this.M = JB.course;
      this.LEVELS = this.course.lessons.LEVELS; // list, byId and inLevel depend on what the visitor likes, see app/likes.js
      this.store = new JB.core.Store(this.course.key);
      this.done = new Set(this.store.get('done', []).filter(this.byId));
      this.root = this.qs('#main');
      this.pageTitle = document.title;
      this.player = null;
      this.hero = null;
      window.addEventListener('hashchange', ((...a) => this.route(...a)));

      const inLesson = () => !!this.player && !JB.shortcuts.dialog;
      JB.shortcuts.register({ key: 'arrowright', label: 'Next step', when: inLesson, run: () => this.player.go(1) });
      JB.shortcuts.register({ key: 'arrowleft', label: 'Previous step', when: inLesson, run: () => this.player.go(-1) });
      [1, 2, 3].forEach((n) => JB.shortcuts.register({ key: String(n), label: 'Choose answer ' + n, hidden: n > 1, when: () => inLesson() && this.player.opts.lesson.steps[this.player.step] === 'check', run: () => this.player.answer(n - 1) }));

      this.course.app = { done: this.done, route: ((...a) => this.route(...a)) };
      Object.defineProperty(this.course.app, 'player', { get: () => this.player });
      this.route();
      return this.course.app;
    }

    /* ---------- routing ---------- */
    route() {
      const [id, step] = decodeURIComponent(location.hash.slice(1)).split('/');
      const l = this.byId(id);
      if (l) this.openLesson(l, Number(step));
      else if (!id || id === 'course' || !this.root.firstElementChild) { this.home(); window.scrollTo(0, 0); }
    }
  }

  return start;
});

/* ---- js/data/lessons/kit.js ---- */
/** Shared by the parts of lessons.js. */
JB.module('pg.caching.parts.LessonsKit', () => {
  const open = ['open', 'Open the photo', 'fa-image'];
  const wait = ['wait', 'Wait 30 seconds', 'fa-clock'];
  const DB = { real: [['server', 'Your app'], ['cache', 'Cache'], ['db', 'Database']] };

  return { open, wait, DB };
});

/* ---- js/data/lessons/basic.js ---- */
/** Lessons: level 1. */
JB.module('pg.caching.parts.LessonsBasic', (JB) => {
  const { open, wait } = JB.require('pg.caching.parts.LessonsKit');

  return [
    /* ------------------------------------------------------------ basic */
    { id: 'what', level: 0, title: 'What is a cache?', term: 'Cache',
      story: 'The bakery is a long walk away. Keep a loaf in the cupboard and the next slice takes a minute.',
      demo: [{ mode: 'off' }, 'open', { mode: 'on', say: 'Now keep some at home.' }, 'open', 'open'],
      try: 'Apps do the same thing with photos, pages and prices.', goal: 'Turn the cache on, then open the photo twice.',
      modes: [['off', 'No cache'], ['on', 'Use a cache']], actions: [open],
      ask: 'Why was the second time faster?', options: ['The server got quicker', 'The copy was closer', 'The photo got smaller'], answer: 1,
      why: 'Nothing about the photo or the server changed. The trip got shorter.',
      recap: 'A cache is a nearby copy of something that is slow to fetch.',
      code: 'const cache = new Map();\n\nif (!cache.has(url)) {\n  cache.set(url, await download(url));\n}\nshow(cache.get(url));',
      ui: 'Browsers already do this for images, styles and scripts.', backend: 'A cache protects your database as well as your users.' },
    { id: 'hit', level: 0, title: 'Hit or miss', term: 'Cache hit, cache miss, hit rate',
      story: 'It is in the cupboard: that is a hit. It is not there: that is a miss, and you walk.',
      demo: ['a', 'b', 'a'],
      try: 'The hit rate is how often the answer was already nearby. Higher is better.', goal: 'Reach a 50% hit rate in four tries or more.',
      actions: [['a', 'Photo', 'fa-image'], ['b', 'Song', 'fa-music'], ['c', 'Video', 'fa-film']],
      ask: '10 requests come in and 8 are found in the cache. What is the hit rate?', options: ['80%', '20%', '8%'], answer: 0,
      why: '8 out of 10 were already nearby. Only 2 needed the long trip.',
      recap: 'A hit is found nearby. A miss needs the long trip. Good caches have many hits.',
      code: 'const hitRate = hits / (hits + misses);',
      ui: 'The Network tab in your browser shows which files came from a cache.', backend: 'Watch the hit rate over time. A sudden drop is an early warning.' },
    { id: 'fresh', level: 0, title: 'Best before', term: 'TTL (time to live)',
      story: 'Bread does not stay fresh for ever, and neither do copies. So each one gets a best-before time.',
      demo: ['open', 'wait', 'wait', 'open'],
      try: 'The ring around the copy shows how much time it has left.', goal: 'Let a copy run out, then open the photo again.',
      modes: [['short', 'Good for 10 seconds'], ['long', 'Good for 60 seconds']], actions: [open, wait],
      ask: 'What suits a football score that changes every minute?', options: ['Keep it for a day', 'Keep it for a year', 'Keep it for a few seconds'], answer: 2,
      why: 'The faster something changes, the shorter its copy should live.',
      recap: 'Every copy needs an end time. Short means fresher. Long means faster.',
      code: '# Keep this copy for 60 seconds\nCache-Control: max-age=60',
      ui: 'Logos can live for months. Prices and scores cannot.', backend: 'Set a time limit on every key, even a long one, so forgotten data goes away.' },
    { id: 'places', level: 0, title: 'Caches along the way', term: 'Browser cache, CDN, server cache',
      story: 'There is a cupboard at home, a corner shop down the road and a shelf at the bakery. Each one saves part of the walk.',
      nodes: { story: [['person', 'You'], ['cupboard', 'Cupboard'], ['shop', 'Corner shop'], ['shelf', 'Bakery shelf'], ['oven', 'Oven']],
        real: [['person', 'You'], ['browser', 'Browser'], ['cdn', 'CDN'], ['cache', 'Server cache'], ['db', 'Database']] },
      demo: ['open', 'open', 'clear1', 'open'],
      try: 'A CDN is a set of computers around the world that keep copies near people.', goal: 'Get the photo from three different places.',
      actions: [open, ['clear1', 'Empty the browser', 'fa-broom'], ['clear2', 'Empty the CDN', 'fa-broom']],
      ask: 'Which cache is closest to the person using the app?', options: ['The database', 'The CDN', 'The browser'], answer: 2,
      why: 'The browser is on their own device, so there is no trip at all.',
      recap: 'There is a cache at every stop. The first one with a copy answers.',
      code: '# The browser keeps it 1 minute, the CDN 1 hour\nCache-Control: max-age=60, s-maxage=3600',
      ui: 'A CDN helps people who live far from your server the most.', backend: 'More layers mean more old copies to think about when data changes.' },
  ];
});

/* ---- js/data/lessons/level-2.js ---- */
/** Lessons: level 2. */
JB.module('pg.caching.parts.LessonsLevel2', (JB) => {
  const { open, wait, DB } = JB.require('pg.caching.parts.LessonsKit');

  return [
    /* ----------------------------------------------------- intermediate */
    { id: 'aside', level: 1, title: 'Look, fetch, save', term: 'Cache-aside',
      story: 'You already know the routine: look in the cupboard, go out if you must, and put some away for next time.',
      nodes: DB, words: { real: { far: 'database', item: 'user', slow: '80 ms' } }, icon: { real: 'fa-user' },
      demo: ['look', 'ask', 'save', 'reply', 'look', 'reply'],
      try: 'Now you are the app. Someone asks for a user. Do the steps in the right order.', goal: 'Answer two requests in a row.',
      actions: [['look', 'Look in the cache', 'fa-magnifying-glass'], ['ask', 'Ask the database', 'fa-database'], ['save', 'Save a copy', 'fa-box-archive'], ['reply', 'Send the answer', 'fa-paper-plane']],
      ask: 'What if the app forgets to save a copy?', options: ['Every request is a miss', 'The app stops working', 'The copy becomes old'], answer: 0,
      why: 'Answers stay correct, but the cache stays empty and nothing gets faster.',
      recap: 'Look in the cache first. If it is not there, fetch it and save a copy.',
      code: 'let user = await cache.get(id);\nif (!user) {\n  user = await db.findUser(id);\n  await cache.set(id, user, { EX: 60 });\n}\nreturn user;',
      ui: 'Data libraries such as TanStack Query follow the same routine in the browser.', backend: 'If the cache is down, this still works. It is only slower.' },
    { id: 'etag', level: 1, title: 'Has it changed?', term: 'ETag and 304 Not Modified',
      story: 'Your copy of a recipe is old. You could walk over for a new one, or phone and ask if it has changed.',
      words: { story: { item: 'recipe', check: '2 min' }, real: { check: '60 ms' } }, icon: { story: 'fa-book-open' },
      demo: [{ mode: 'ask' }, 'open', 'wait', 'open'],
      try: 'Asking is much lighter than downloading everything again.', goal: 'Get the reply “no change”.',
      modes: [['again', 'Download again'], ['ask', 'Ask first']], actions: [open, wait, ['change', 'Change the photo', 'fa-pen']],
      ask: 'The server says nothing has changed. What does it send?', options: ['The whole file', 'A short reply with no file', 'An error'], answer: 1,
      why: 'The copy you have is still right, so sending it again would be a waste.',
      recap: 'An old copy may still be right. Ask before you download it again.',
      code: 'GET /photo.jpg\nIf-None-Match: "v1"\n\n304 Not Modified',
      ui: 'It saves data, but there is still a round trip. For instant, use a longer time.', backend: 'Make the check cheap. If it costs as much as the full answer, you gain little.' },
    { id: 'clear', level: 1, title: 'When the truth changes', term: 'Cache invalidation',
      story: 'You keep a note of the bread price. The baker changes it. Your note is now wrong and nobody told you.',
      nodes: DB, words: { story: { item: 'price' }, real: { far: 'database', item: 'price', slow: '80 ms' } }, icon: { story: 'fa-tag', real: 'fa-tag' },
      demo: [{ mode: 'leave' }, 'change', 'open', { mode: 'delete', say: 'This time, bin the old note.' }, 'change', 'open'],
      try: 'The shop changes a price. What should happen to the copy?', goal: 'Change the price, then read the right one.',
      modes: [['leave', 'Leave the copy'], ['delete', 'Delete the copy']], actions: [['open', 'Read the price', 'fa-tag'], ['change', 'Change the price', 'fa-pen']],
      ask: 'Someone saves their new name but still sees the old one. Why?', options: ['The old copy was not cleared', 'Their internet is slow', 'The database is full'], answer: 0,
      why: 'The database is right. The app is still reading the old copy.',
      recap: 'When the original changes, delete the copy. The next read brings a fresh one.',
      code: 'await db.setPrice(id, 12);\nawait cache.del(`price:${id}`);',
      ui: 'After a save, refresh what is on screen, or people think the save failed.', backend: 'Change the database first, then delete the copy.' },
    { id: 'full', level: 1, spaces: 3, title: 'When the cupboard is full', term: 'Eviction: LRU, LFU, FIFO',
      story: 'There are only three spaces. To fit something new, something has to go. Which one would you miss least?',
      demo: ['a', 'b', 'c', 'a', 'd'],
      try: 'This cache holds three things. The tag shows what leaves next.', goal: 'Open four different things. Try another rule and watch the tag move.',
      keep: true, modes: [['lru', 'Not used lately'], ['lfu', 'Used least'], ['fifo', 'Oldest']],
      actions: [['a', 'Photo', 'fa-image'], ['b', 'Song', 'fa-music'], ['c', 'Video', 'fa-film'], ['d', 'Map', 'fa-map'], ['e', 'Page', 'fa-file-lines']],
      ask: 'With the “not used lately” rule, what leaves first?', options: ['The biggest one', 'The newest one', 'The one untouched for longest'], answer: 2,
      why: 'If nobody has asked for it in a while, they probably will not ask soon.',
      recap: 'A full cache must drop something. The rule decides what.',
      code: '# Redis: drop what was not used lately\nmaxmemory 256mb\nmaxmemory-policy allkeys-lru',
      ui: 'Caches inside your app need a size limit too, or memory keeps growing.', backend: '“Not used lately” (LRU) is a good default. Use LFU when a few items stay popular.' },
  ];
});

/* ---- js/data/lessons/level-3.js ---- */
/** Lessons: level 3. */
JB.module('pg.caching.parts.LessonsLevel3', (JB) => {
  const { wait, DB } = JB.require('pg.caching.parts.LessonsKit');

  return [
    /* --------------------------------------------------------- advanced */
    { id: 'swr', level: 2, title: 'Serve now, refresh behind', term: 'stale-while-revalidate',
      story: 'Yesterday’s loaf is fine for breakfast. Eat it now, and have a fresh one delivered while you do.',
      words: { real: { item: 'page' } }, icon: { real: 'fa-newspaper' },
      demo: [{ mode: 'swr' }, 'wait', 'open', 'open'],
      try: 'The copy has run out. Should people wait, or see the old page for a moment?', goal: 'Get a fast answer from an old copy.',
      modes: [['wait', 'Make them wait'], ['swr', 'Serve old, refresh behind']], actions: [['open', 'Open the page', 'fa-newspaper'], wait],
      ask: 'Where is this a bad idea?', options: ['A blog’s front page', 'Your bank balance', 'A list of news stories'], answer: 1,
      why: 'A slightly old story is harmless. A wrong balance is not.',
      recap: 'If slightly old is fine, answer at once and refresh in the background.',
      code: 'Cache-Control: max-age=10,\n  stale-while-revalidate=60',
      ui: 'No spinner on repeat visits. Show new content gently so the page does not jump.', backend: 'Decide per page how old is too old.' },
    { id: 'names', level: 2, title: 'New version, new name', term: 'Cache busting',
      story: 'The jam recipe improves, but the label stays the same, so you keep eating the old jar. A new label fixes that.',
      words: { story: { item: 'jam' }, real: { item: 'app code' } }, icon: { story: 'fa-jar', real: 'fa-file-code' },
      demo: [{ mode: 'same' }, 'change', 'open', { mode: 'new', say: 'Now the label changes too.' }, 'change', 'open'],
      try: 'Browsers may keep your code for a year. You cannot reach in and delete it.', goal: 'Release a new version, then visit and see it.',
      modes: [['same', 'Always app.js'], ['new', 'app.v1.js, app.v2.js']], actions: [['open', 'Visit the site', 'fa-globe'], ['change', 'Release a version', 'fa-rocket']],
      ask: 'Why does a new file name work?', options: ['It deletes the old copy', 'It makes the file smaller', 'No cache has a copy under that name'], answer: 2,
      why: 'The old copy is still there. Nobody asks for it any more.',
      recap: 'You cannot clear other people’s caches. Give the new version a new name.',
      code: '<!-- The page itself is always checked -->\n<script src="/app.8f3a1c.js"></script>\n\n# The named file can stay for a year\nCache-Control: max-age=31536000, immutable',
      ui: 'Your build tool can add the code to the name for you.', backend: 'Keep old files for a while. Open tabs may still ask for them.' },
    { id: 'write', level: 2, title: 'Save now or save later', term: 'Write-through and write-behind',
      story: 'You take an order. Copy it into the order book now, or leave it on the notepad and copy it later. Notepads get lost.',
      nodes: { story: [['person', 'You'], ['note', 'Notepad'], ['book', 'Order book']], real: DB.real },
      words: { story: { near: 'notepad', far: 'order book', item: 'order', slow: '5 min' }, real: { far: 'database', item: 'note', slow: '80 ms' } }, icon: { story: 'fa-receipt', real: 'fa-note-sticky' },
      demo: [{ mode: 'later' }, 'save', 'crash', { mode: 'both', say: 'This time, copy it straight away.' }, 'save', 'crash'],
      try: 'Saving can go through a cache too. Fast and safe pull in different directions.', goal: 'Save a note, crash the cache, and still have the note.',
      modes: [['later', 'Cache now, database later'], ['both', 'Both now']], actions: [['save', 'Save a note', 'fa-note-sticky'], ['send', 'Send to the database', 'fa-share'], ['crash', 'Crash the cache', 'fa-bolt']],
      ask: 'Which data can risk “later”?', options: ['A payment', 'A count of page views', 'A new password'], answer: 1,
      why: 'Losing a few page views does no harm. Losing a payment does.',
      recap: 'Saving to both is slower but safe. Saving later is fast, and you can lose data.',
      code: '// Both now (write-through)\nawait db.save(note);\nawait cache.set(note.id, note);\n\n// Later (write-behind)\nawait cache.set(note.id, note);\nqueue.add(note);',
      ui: 'Only say “Saved” when losing it is no longer possible.', backend: 'A third way, write-around, saves to the database only and lets the next read fill the cache.' },
    { id: 'private', level: 2, title: 'Yours or everyone’s', term: 'Private and shared caches',
      story: 'A shared shelf is great for bread. It is a terrible place for Asha’s bank letter.',
      nodes: { story: [['people', 'Asha and Ben'], ['shelf', 'Shared shelf'], ['bank', 'Bank']], real: [['people', 'Asha and Ben'], ['cdn', 'Shared cache'], ['server', 'Server']] },
      words: { story: { near: 'shared shelf', far: 'bank', item: 'letter' }, real: { near: 'shared cache', item: 'account page' } }, icon: { story: 'fa-envelope', real: 'fa-address-card' },
      demo: [{ mode: 'shared' }, 'asha', 'ben', { mode: 'private', say: 'Now mark it private.' }, 'asha', 'ben'],
      try: 'Asha and Ben open the same address, /account, but should see different pages.', goal: 'Show each person their own page.',
      modes: [['shared', 'Keep a shared copy'], ['private', 'Mark it private']], actions: [['asha', 'Asha opens it', 'fa-user'], ['ben', 'Ben opens it', 'fa-user']],
      ask: 'What is safe to keep in a shared cache?', options: ['The site logo', 'A shopping basket', 'A medical record'], answer: 0,
      why: 'Everyone sees the same logo. The others belong to one person.',
      recap: 'Shared caches are for things everyone sees. Mark personal pages private.',
      code: '# Only this person’s browser may keep it\nCache-Control: private, max-age=60\n\n# Nobody may keep it\nCache-Control: no-store',
      ui: 'Clear personal data stored in the browser when someone signs out.', backend: 'If you cache personal data yourself, put the user in the key: basket:asha.' },
  ];
});

/* ---- js/data/lessons/level-4.js ---- */
/** Lessons: level 4. */
JB.module('pg.caching.parts.LessonsLevel4', (JB) => {
  const { DB } = JB.require('pg.caching.parts.LessonsKit');

  return [
    /* ----------------------------------------------------------- expert */
    { id: 'crowd', level: 3, title: 'The crowd at the door', term: 'Cache stampede',
      story: 'The last loaf goes, and 100 people run to the bakery at once. It would be calmer to send one person.',
      nodes: { story: [['people', '100 people'], ['cupboard', 'Cupboard'], ['bakery', 'Bakery']], real: [['people', '100 visitors'], ['cache', 'Cache'], ['db', 'Database']] },
      words: { story: { jam: '3 hours' }, real: { far: 'database', item: 'page', slow: '200 ms', jam: '9 s' } }, icon: { real: 'fa-newspaper' },
      demo: [{ mode: 'none' }, 'crowd', { mode: 'one', say: 'Now send just one person.' }, 'crowd'],
      try: 'A popular copy runs out at the busiest moment.', goal: 'Serve 100 visitors with one trip to the database.',
      modes: [['none', 'No plan'], ['one', 'One goes, others wait'], ['early', 'Renew it early']], actions: [['crowd', 'Send 100 visitors', 'fa-people-group']],
      ask: 'Why is a stampede dangerous?', options: ['The cache fills up', 'The database gets the same question 100 times at once', 'Visitors see an old page'], answer: 1,
      why: 'The database slows down, so more people wait, so more requests pile up.',
      recap: 'When a popular copy runs out, let one request refill it.',
      code: '// Only the first caller gets the lock\nconst first = await redis.set(lock, 1,\n  { NX: true, EX: 5 });\nif (first) await refill(key);\nelse await waitFor(key);',
      ui: 'When something fails, retry after a random pause, not all together.', backend: 'Renewing early is smoothest for a few very popular items.' },
    { id: 'spread', level: 3, title: 'All at the same time', term: 'Cache avalanche and jitter',
      story: 'Fill the whole cupboard on Monday and it all goes off on the same day. Buy on different days instead.',
      words: { real: { far: 'database' } }, nodes: DB,
      demo: [{ mode: 'same' }, 'minute', { mode: 'spread', say: 'Now with different dates.' }, 'minute'],
      try: 'Six copies were saved together, so they run out together.', goal: 'Get through a minute with no more than two trips at once.',
      modes: [['same', 'Same end time'], ['spread', 'Mixed end times']], actions: [['minute', 'Let a minute pass', 'fa-clock']],
      ask: 'What is the simplest fix?', options: ['Add a small random amount to each end time', 'Never let copies run out', 'Buy a bigger database'], answer: 0,
      why: 'The same work gets done, but spread out so nothing is overwhelmed.',
      recap: 'Copies saved together run out together. Mix the end times a little.',
      code: 'const ttl = 60 + Math.random() * 15;\nawait cache.set(key, value, { EX: ttl });',
      ui: 'The same goes for timers: do not let every open tab refresh on the hour.', backend: 'Watch for this after a restart, when the whole cache is filled at once.' },
    { id: 'missing', level: 3, title: 'Asking for nothing', term: 'Cache penetration and negative caching',
      story: 'People keep asking for blue cake. The bakery has never sold it, so every trip is wasted. Leave a note: no blue cake.',
      nodes: DB, words: { story: { item: 'blue cake' }, real: { far: 'database', item: 'page', slow: '80 ms' } }, icon: { story: 'fa-cake-candles', real: 'fa-file-circle-question' },
      demo: [{ mode: 'forget' }, 'open', 'open', { mode: 'remember', say: 'Now leave a note.' }, 'open', 'open'],
      try: 'Nothing found means nothing saved, so every request goes all the way.', goal: 'Ask twice, with no second trip to the database.',
      modes: [['forget', 'Save only real answers'], ['remember', 'Save “not found” too']], actions: [['open', 'Ask for a missing page', 'fa-file-circle-question']],
      ask: 'How long should a “not found” note last?', options: ['For ever', 'A short time', 'It should not be saved'], answer: 1,
      why: 'The page may be created later, and the note would then be wrong.',
      recap: 'Remember “not found” for a short time, so pointless questions stay cheap.',
      code: 'const page = await db.find(id);\nawait cache.set(id, page ?? "NOT_FOUND",\n  { EX: page ? 300 : 30 });',
      ui: 'Check obvious mistakes in the form before you send them.', backend: 'For attacks with endless made-up ids, add rate limits or a Bloom filter.' },
    { id: 'servers', level: 3, holds: [1, 2, 3], title: 'One cache is not enough', term: 'Sharding and consistent hashing',
      story: 'Two cupboards are full, so you buy a third. Do you re-sort everything, or move only a few things over?',
      nodes: { story: [['person', 'You'], ['cupboard', 'Cupboard A'], ['cupboard', 'Cupboard B'], ['cupboard', 'Cupboard C']], real: [['server', 'Your app'], ['cache', 'Cache A'], ['cache', 'Cache B'], ['cache', 'Cache C']] },
      demo: [{ mode: 'split' }, 'add', { mode: 'ring', say: 'Now move only what you must.' }, 'add'],
      try: 'Twelve items are shared between two caches. Traffic grows, so you add a third.', goal: 'Add a cache and move four items or fewer.',
      modes: [['split', 'Divide by number of caches'], ['ring', 'Consistent hashing']], actions: [['add', 'Add a third cache', 'fa-plus']],
      ask: 'Why does moving many items hurt?', options: ['Moved items are misses at first', 'The items get damaged', 'It uses more colours'], answer: 0,
      why: 'Apps look in the new place, find nothing, and all go to the database.',
      recap: 'Share items so that adding a cache moves only a few of them.',
      code: '// Moves most items when count changes\nserver = hash(key) % count;\n\n// Moves about 1 in count\nserver = ring.next(hash(key));',
      ui: 'You will not see this one, but you feel it when a site slows after an upgrade.', backend: 'Redis Cluster uses a similar idea: 16,384 fixed slots that move between servers.' },
    { id: 'live', level: 3, title: 'Run it live', term: 'a caching strategy', live: true,
      try: 'A busy page, with simulated visitors arriving non-stop. Change the plan while it runs.', goal: 'At 120 visits a second or more, keep the slowest visits under 50 ms.',
      ask: 'Your site gets slow and the hit rate just dropped. Where do you look first?', options: ['The colour of the buttons', 'What cleared or expired in the cache', 'The visitors’ laptops'], answer: 1,
      why: 'Fewer hits mean more long trips. Find out why the copies went away.',
      recap: 'Keep copies close, give them an end time, clear them when the truth changes, and plan for the crowd.',
      code: 'cache_hits_total\ncache_misses_total\ncache_evictions_total\ndb_queries_per_second',
      ui: 'Measure what people feel: how long until the page is useful.', backend: 'Track hit rate, slowest requests, evictions and database load together.' },
  ];
});

/* ---- js/data/likes/sports.js ---- */
/** Caching, taught with sports. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.caching.likes.Sports', () => ({
  start: 'the score of a match', want: 'to know the score',
  words: { near: 'notebook', far: 'stadium', item: 'score' },
  nodes: [['person', 'You'], ['note', 'Notebook'], ['stadium', 'Stadium']],
  items: { a: ['score', 'fa-list-ol'], b: ['fixture list', 'fa-calendar-days'], c: ['team sheet', 'fa-users'], d: ['league table', 'fa-ranking-star'], e: ['ground map', 'fa-map'], f: ['match photo', 'fa-camera'] },
  lessons: {
    what: { story: 'The stadium is a long walk away. Write the score in your notebook and the next look takes a minute.', say: 'Now keep a note of it.' },
    hit: { story: 'It is in your notebook: that is a hit. It is not there: that is a miss, and you walk to the stadium.' },
    fresh: { story: 'A score does not stay right for ever, and neither do copies. So each one gets an end time.' },
    places: { story: 'There is a note in your notebook, a screen in the café and a board at the club. Each one saves part of the walk.',
      nodes: [['person', 'You'], ['note', 'Notebook'], ['screen', 'Café screen'], ['board', 'Club board'], ['stadium', 'Stadium']] },
    aside: { story: 'You already know the routine: look in the notebook, go out if you must, and write it down for next time.' },
    etag: { story: 'Your fixture list is old. You could walk over for a new one, or phone and ask if it has changed.', words: { item: 'fixture list' }, icon: 'fa-calendar-days' },
    clear: { story: 'You keep a note of the ticket price. The club changes it. Your note is now wrong and nobody told you.' },
    full: { title: 'When the notebook is full', story: 'The page has room for only three things. To add something new, something has to go. Which one would you miss least?' },
    swr: { story: 'The score from ten minutes ago is fine for a chat. Use it now, and have someone fetch the new one while you talk.' },
    names: { story: 'The team changes, but the sheet has the same title, so you keep reading the old one. A new date in the title fixes that.', words: { item: 'team sheet' }, icon: 'fa-users', say: 'Now the title changes too.' },
    write: { story: 'You keep score at a match. Copy each point into the score book now, or leave it on the notepad and copy it later. Notepads get lost.',
      nodes: [['person', 'You'], ['note', 'Notepad'], ['book', 'Score book']], words: { near: 'notepad', far: 'score book', item: 'point' }, icon: 'fa-list-ol' },
    private: { story: 'A shared locker is great for footballs. It is a terrible place for Asha’s medical report.',
      nodes: [['people', 'Asha and Ben'], ['cupboard', 'Shared locker'], ['doctor', 'Team doctor']], words: { near: 'shared locker', far: 'team doctor', item: 'medical report' }, icon: 'fa-file-medical' },
    crowd: { story: 'A goal goes in, the old score is no use, and 100 fans run to the stadium at once. It would be calmer to send one person.',
      nodes: [['people', '100 fans'], ['note', 'Notebook'], ['stadium', 'Stadium']] },
    spread: { story: 'Write every note on Monday and they all go out of date on the same day. Write them on different days instead.' },
    missing: { story: 'People keep asking for the score of a match that was never played, so every trip is wasted. Leave a note: no such match.', words: { item: 'such match' }, icon: 'fa-circle-question' },
    servers: { story: 'Two notebooks are full, so you buy a third. Do you rewrite everything, or move only a few pages over?',
      nodes: [['person', 'You'], ['note', 'Notebook A'], ['note', 'Notebook B'], ['note', 'Notebook C']] },
  },
}));

/* ---- js/data/likes/movies.js ---- */
/** Caching, taught with movies. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.caching.likes.Movies', () => {
  const guide = { words: { item: 'film guide' }, icon: 'fa-newspaper' };

  return {
    start: 'a film for tonight', want: 'to watch a film',
    words: { near: 'cabinet', far: 'film library', item: 'film' },
    nodes: [['person', 'You'], ['cupboard', 'Cabinet'], ['bank', 'Film library']],
    items: { a: ['film', 'fa-film'], b: ['poster', 'fa-image'], c: ['script', 'fa-file-lines'], d: ['soundtrack', 'fa-music'], e: ['trailer', 'fa-clapperboard'], f: ['film guide', 'fa-newspaper'] },
    lessons: {
      what: { story: 'The film library is across town. Keep a film in your cabinet and the next movie night starts in a minute.', say: 'Now keep one at home.' },
      hit: { story: 'It is in the cabinet: that is a hit. It is not there: that is a miss, and you cross town.' },
      fresh: { ...guide, story: 'A film guide does not stay right for ever, and neither do copies. So each one gets a best-before time.' },
      places: { story: 'There is your cabinet, a friend next door and a kiosk in town. Each one saves part of the trip.',
        nodes: [['person', 'You'], ['cupboard', 'Cabinet'], ['friend', 'Friend'], ['shop', 'Kiosk'], ['bank', 'Film library']] },
      aside: { story: 'You already know the routine: look in the cabinet, cross town if you must, and put a copy away for next time.' },
      etag: { ...guide, story: 'Your film guide is old. You could cross town for a new one, or phone and ask if it has changed.' },
      clear: { story: 'You keep a note of the ticket price. The cinema changes it. Your note is now wrong and nobody told you.',
        nodes: [['person', 'You'], ['note', 'Notebook'], ['cinema', 'Cinema']], words: { near: 'notebook', far: 'cinema' } },
      full: { title: 'When the cabinet is full', story: 'There are only three spaces. To fit something new, something has to go. Which one would you miss least?' },
      swr: { ...guide, story: 'Last week’s film guide will do while the popcorn pops. Read it now, and have the new one delivered while you do.' },
      names: { story: 'The film gets a better ending, but the box looks the same, so you keep watching the old one. A new title fixes that.', words: { item: 'film' }, icon: 'fa-film', say: 'Now the title changes too.' },
      write: { story: 'You sell a cinema seat. Copy it into the booking book now, or leave it on the notepad and copy it later. Notepads get lost.',
        nodes: [['person', 'You'], ['note', 'Notepad'], ['book', 'Booking book']], words: { near: 'notepad', far: 'booking book', item: 'booking' }, icon: 'fa-ticket' },
      private: { story: 'A shared cabinet is great for films. It is a terrible place for Asha’s bank letter.',
        nodes: [['people', 'Asha and Ben'], ['cupboard', 'Shared cabinet'], ['bank', 'Bank']], words: { near: 'shared cabinet' } },
      crowd: { story: 'The film everyone wants is due back, and 100 people cross town at once. It would be calmer to send one person.',
        nodes: [['people', '100 film fans'], ['cupboard', 'Cabinet'], ['bank', 'Film library']] },
      spread: { story: 'Borrow everything on Monday and it is all due back on the same day. Borrow on different days instead.' },
      missing: { story: 'People keep asking for a sequel that was never made, so every trip is wasted. Leave a note: no such sequel.', words: { item: 'such sequel' }, icon: 'fa-film' },
      servers: { story: 'Two cabinets are full, so you buy a third. Do you re-sort every film, or move only a few over?',
        nodes: [['person', 'You'], ['cupboard', 'Cabinet A'], ['cupboard', 'Cabinet B'], ['cupboard', 'Cabinet C']] },
    },
  };
});

/* ---- js/data/likes/music.js ---- */
/** Caching, taught with music. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.caching.likes.Music', () => {
  const chart = { words: { item: 'music chart' }, icon: 'fa-chart-simple' };

  return {
    start: 'a favourite record', want: 'to hear a record',
    words: { near: 'record box', far: 'record shop', item: 'record' },
    nodes: [['person', 'You'], ['crate', 'Record box'], ['records', 'Record shop']],
    items: { a: ['record', 'fa-record-vinyl'], b: ['CD', 'fa-compact-disc'], c: ['songbook', 'fa-book-open'], d: ['poster', 'fa-image'], e: ['guitar pick', 'fa-guitar'], f: ['microphone', 'fa-microphone'] },
    lessons: {
      what: { story: 'The record shop is a long walk away. Keep a record in your box and the next song starts in a minute.', say: 'Now keep one at home.' },
      hit: { story: 'It is in the record box: that is a hit. It is not there: that is a miss, and you walk to the shop.' },
      fresh: { ...chart, story: 'A music chart does not stay right for ever, and neither do copies. So each one gets a best-before time.' },
      places: { story: 'There is your record box, a friend next door and a stall at the market. Each one saves part of the walk.',
        nodes: [['person', 'You'], ['crate', 'Record box'], ['friend', 'Friend'], ['shop', 'Market stall'], ['records', 'Record shop']] },
      aside: { story: 'You already know the routine: look in the record box, go out if you must, and put a copy away for next time.' },
      etag: { story: 'Your list of tour dates is old. You could walk over for a new one, or phone and ask if it has changed.', words: { item: 'tour list' }, icon: 'fa-calendar-days' },
      clear: { story: 'You keep a note of the ticket price. The concert hall changes it. Your note is now wrong and nobody told you.',
        nodes: [['person', 'You'], ['note', 'Notebook'], ['hall', 'Concert hall']], words: { near: 'notebook', far: 'concert hall' } },
      full: { title: 'When the record box is full', story: 'There are only three spaces. To fit something new, something has to go. Which one would you miss least?' },
      swr: { ...chart, story: 'Last week’s chart is fine to start the party. Play it now, and have the new one delivered while you dance.' },
      names: { story: 'The band records the song again, but the sleeve looks the same, so you keep playing the old one. A new sleeve fixes that.', words: { item: 'record' }, icon: 'fa-record-vinyl', say: 'Now the sleeve changes too.' },
      write: { story: 'You take song requests at a party. Copy each one into the request book now, or leave it on the notepad and copy it later. Notepads get lost.',
        nodes: [['person', 'You'], ['note', 'Notepad'], ['book', 'Request book']], words: { near: 'notepad', far: 'request book', item: 'request' }, icon: 'fa-music' },
      private: { story: 'A shared record box is great for records. It is a terrible place for Asha’s bank letter.',
        nodes: [['people', 'Asha and Ben'], ['crate', 'Shared box'], ['bank', 'Bank']], words: { near: 'shared box' } },
      crowd: { story: 'The hit of the summer is worn out, and 100 fans run to the record shop at once. It would be calmer to send one person.',
        nodes: [['people', '100 fans'], ['crate', 'Record box'], ['records', 'Record shop']] },
      spread: { story: 'Borrow everything on Monday and it all has to go back on the same day. Borrow on different days instead.' },
      missing: { story: 'People keep asking for an album the band never made, so every trip is wasted. Leave a note: no such album.', words: { item: 'such album' }, icon: 'fa-record-vinyl' },
      servers: { story: 'Two record boxes are full, so you buy a third. Do you re-sort every record, or move only a few over?',
        nodes: [['person', 'You'], ['crate', 'Box A'], ['crate', 'Box B'], ['crate', 'Box C']] },
    },
  };
});

/* ---- js/data/likes/games.js ---- */
/** Caching, taught with games. What each field does: ../../../../shared/course/likes.js */
JB.module('pg.caching.likes.Games', () => ({
  start: 'a healing potion', want: 'a healing potion',
  words: { near: 'backpack', far: 'village', item: 'potion' },
  nodes: [['person', 'You'], ['backpack', 'Backpack'], ['village', 'Village']],
  items: { a: ['potion', 'fa-flask'], b: ['shield', 'fa-shield-halved'], c: ['key', 'fa-key'], d: ['map', 'fa-map'], e: ['gem', 'fa-gem'], f: ['scroll', 'fa-scroll'] },
  lessons: {
    what: { story: 'The village is a long ride away. Keep a spare potion in your backpack and the next one takes a minute.', say: 'Now carry a spare one.' },
    hit: { story: 'It is in your backpack: that is a hit. It is not there: that is a miss, and you ride to the village.' },
    fresh: { story: 'A potion does not keep its power for ever, and copies go out of date too. So each one gets a best-before time.' },
    places: { story: 'There is your backpack, a chest at the camp and a trader on the road. Each one saves part of the ride.',
      nodes: [['person', 'You'], ['backpack', 'Backpack'], ['chest', 'Camp chest'], ['shop', 'Trader'], ['village', 'Village']] },
    aside: { story: 'You already know the routine: look in the backpack, ride out if you must, and pack a spare for next time.' },
    etag: { story: 'Your map is old. You could ride back for a new one, or send a message and ask if it has changed.', words: { item: 'map' }, icon: 'fa-map' },
    clear: { story: 'You keep a note of the price of a shield. The trader changes it. Your note is now wrong and nobody told you.',
      nodes: [['person', 'You'], ['note', 'Notebook'], ['shop', 'Trader']], words: { near: 'notebook', far: 'trader' } },
    full: { title: 'When the backpack is full', story: 'There are only three slots. To fit something new, something has to go. Which one would you miss least?' },
    swr: { story: 'Yesterday’s potion is a little weak, but it works. Drink it now, and have a fresh one delivered while you play.' },
    names: { story: 'The spell gets stronger, but the scroll keeps its name, so you keep casting the old one. A new name fixes that.', words: { item: 'spell' }, icon: 'fa-scroll', say: 'Now the name changes too.' },
    write: { story: 'You find treasure. Save your game now, or play on and save later. If the game crashes, what you did not save is gone.',
      nodes: [['person', 'You'], ['screen', 'Game'], ['disk', 'Save file']], words: { near: 'game', far: 'save file', item: 'treasure' }, icon: 'fa-gem', say: 'This time, save it straight away.' },
    private: { story: 'A shared chest is great for potions. It is a terrible place for Asha’s house key.',
      nodes: [['people', 'Asha and Ben'], ['chest', 'Shared chest'], ['shop', 'Locksmith']], words: { near: 'shared chest', far: 'locksmith', item: 'house key' }, icon: 'fa-key' },
    crowd: { story: 'The big fight starts, the potion has gone bad, and 100 players ride to the village at once. It would be calmer to send one rider.',
      nodes: [['people', '100 players'], ['backpack', 'Backpack'], ['village', 'Village']] },
    spread: { story: 'Pack everything on Monday and it all goes bad on the same day. Pack on different days instead.' },
    missing: { story: 'Players keep asking for a sword that is not in the game, so every ride is wasted. Leave a note: no such sword.', words: { item: 'such sword' }, icon: 'fa-circle-question' },
    servers: { story: 'Two chests are full, so you build a third. Do you re-sort everything, or move only a few things over?',
      nodes: [['person', 'You'], ['chest', 'Chest A'], ['chest', 'Chest B'], ['chest', 'Chest C']] },
  },
}));

/* ---- js/data/lessons.js ---- */
/**
 * Caching course content. Every lesson has the same four steps:
 *   story   an everyday picture (plays by itself from `demo`)
 *   try     the same picture as a real system, with a small goal
 *   check   one question
 *   recap   one sentence, the real term, code and tips
 * `nodes` are [art, name] pairs from left to right. Words in {braces} are filled
 * in by the simulation, so one script can speak both "bakery" and "server". The other everyday
 * pictures a visitor can choose are in ./likes/; see ../../../shared/course/likes.js.
 */
JB.module('pg.caching.lessons', (JB) => {
  const LEVELS = [
    { id: 'basic', name: 'Basic', about: 'What a cache is, and why it feels fast.' },
    { id: 'intermediate', name: 'Intermediate', about: 'How apps fill, check, clear and limit a cache.' },
    { id: 'advanced', name: 'Advanced', about: 'Trade-offs between speed, safety and fresh data.' },
    { id: 'expert', name: 'Expert', about: 'What goes wrong with a crowd, and how to stop it.' },
  ];

  const NODES = {
    story: [['person', 'You'], ['cupboard', 'Cupboard'], ['bakery', 'Bakery']],
    real: [['browser', 'App'], ['cache', 'Cache'], ['server', 'Server']],
  };
  const WORDS = {
    story: { near: 'cupboard', far: 'bakery', item: 'bread', fast: '1 min', slow: '20 min' },
    real: { near: 'cache', far: 'server', item: 'photo', fast: '2 ms', slow: '200 ms' },
  };
  /** [name, icon] for lessons that use several things. */
  const ITEMS = {
    story: { a: ['bread', 'fa-bread-slice'], b: ['cheese', 'fa-cheese'], c: ['apple', 'fa-apple-whole'], d: ['cookie', 'fa-cookie'], e: ['egg', 'fa-egg'], f: ['carrot', 'fa-carrot'] },
    real: { a: ['photo', 'fa-image'], b: ['song', 'fa-music'], c: ['video', 'fa-film'], d: ['map', 'fa-map'], e: ['page', 'fa-file-lines'], f: ['chart', 'fa-chart-simple'] },
  };

  const list = [
    ...JB.require('pg.caching.parts.LessonsBasic'),
    ...JB.require('pg.caching.parts.LessonsLevel2'),
    ...JB.require('pg.caching.parts.LessonsLevel3'),
    ...JB.require('pg.caching.parts.LessonsLevel4'),
  ];
  list.forEach((l) => { l.nodes = Object.assign({}, NODES, l.nodes); l.tips = [['If you build screens', l.ui], ['If you build servers', l.backend]]; l.steps = l.live ? ['try', 'check', 'recap'] : ['story', 'try', 'check', 'recap']; });
  const { Sports, Movies, Music, Games } = JB.pg.caching.likes;
  const likes = { everyday: { start: 'a loaf of bread', want: 'some bread' }, sports: Sports, movies: Movies, music: Music, games: Games };
  return Object.assign({ LEVELS, WORDS, ITEMS }, JB.require('course.likes').wardrobe(list, likes));
});

/* ---- js/core/cache.js ---- */
/**
 * Cache: a small key-value cache on a virtual clock, with a size limit and an
 * eviction policy. Pure and deterministic: callers pass the time in.
 */
JB.module('pg.caching.Cache', () => {
  class Cache {
    constructor(opts) {
      const o = Object.assign({ capacity: Infinity, policy: 'lru' }, opts);
      this.capacity = o.capacity; this.policy = o.policy;
      this.map = new Map(); this.seq = 0;
      this.freq = o.remember ? new Map() : null; // how often each key is asked for, even while not cached
    }
    /** The entry for `key` (fresh or stale) or null. Counts as a use. */
    get(key) {
      const e = this.map.get(key);
      if (this.freq) this.freq.set(key, (this.freq.get(key) || 0) + 1);
      if (!e) return null;
      e.used = ++this.seq; e.hits++;
      return e;
    }
    /** Store a value; returns the evicted key, if any. */
    set(key, version, now, ttl) {
      let evicted = null;
      const old = this.map.get(key);
      if (!old && this.map.size >= this.capacity) {
        const rank = { lru: (e) => e.used, fifo: (e) => e.added, lfu: (e) => e.hits * 1e6 + e.used }[this.policy];
        if (this.freq) this.map.forEach((e, k) => { e.hits = this.freq.get(k) || 0; });
        evicted = [...this.map].sort((a, b) => rank(a[1]) - rank(b[1]))[0][0];
        this.map.delete(evicted);
      }
      const n = ++this.seq;
      this.map.set(key, { version, storedAt: now, expiresAt: now + ttl, added: old ? old.added : n, used: n, hits: old ? old.hits : 1 });
      return evicted;
    }
    delete(key) { return this.map.delete(key); }
    clear() { this.map.clear(); }
    static fresh(e, now) { return !!e && now < e.expiresAt; }
    entries(now) { return [...this.map].map(([key, e]) => ({ key, version: e.version, fresh: now < e.expiresAt, left: Math.max(0, e.expiresAt - now) })); }
  }
  return Cache;
});

/* ---- js/core/lab/kit.js ---- */
/** Shared by the parts of lab.js. */
JB.module('pg.caching.parts.LabKit', () => {
  const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];

  const price = (v) => '$' + (8 + v * 2);

  /** Which entry leaves next, or null while there is space. */
  function victim(s) {
    const all = s.stores[1] ? [...s.stores[1].values()] : [];
    if (all.length < 3) return null;
    const rank = { lru: (e) => e.used, lfu: (e) => e.count * 1e6 + e.used, fifo: (e) => e.added }[s.mode];
    return all.sort((a, b) => rank(a) - rank(b))[0];
  }

  function mark(s) { const v = victim(s); (s.stores[1] || new Map()).forEach((e) => { e.note = e === v ? 'next out' : ''; }); }

  return { LETTERS, price, victim, mark };
});

/* ---- js/core/lab/rules-basics.js ---- */
/** Rules of the first lessons. */
JB.module('pg.caching.parts.LabRulesBasics', () => {
  return {
    what(s) {
      if (s.mode === 'off') {
        s.beat('Off to the {far}.', { move: [0, 2], carry: 'ask' });
        s.beat('Back with the {item}. That took a while.', { move: [2, 0], carry: 'item', land: 'ok', result: s.result(false) });
      } else if (s.read('x') === 'hit') s.done = true;
    },
    hit(s, key) {
      const [name, icon] = s.item(key);
      s.read(key, { icon, name, meter: (x) => 'Hit rate: ' + Math.round((x.hits / x.tries) * 100) + '%' });
      if (s.tries >= 4 && s.hits / s.tries >= 0.5) s.done = true;
    },
    fresh(s, id) {
      if (id === 'wait') { s.wait(30); return; }
      if (s.read('x', { ttl: s.mode === 'short' ? 10 : 60 }) === 'expired') s.done = true;
    },
    places(s, id) {
      const names = s.lesson.nodes[s.view].map((n) => n[1]);
      if (id !== 'open') { const n = Number(id.slice(5)); s.drop(n); s.beat(names[n] + ' is now empty.', { land: 'miss', at: n }); return; }
      const times = s.view === 'story' ? ['', '1 min', '5 min', '12 min', '20 min'] : ['', '1 ms', '20 ms', '60 ms', '200 ms'];
      let at = 1;
      for (; at < 4 && !s.get(at, 'x'); at++) s.beat(names[at] + ': not here.', { move: [at - 1, at], carry: 'ask', land: 'miss' });
      s.beat(names[at] + ': found it.', { move: [at - 1, at], carry: 'ask', land: 'good' });
      s.found.add(at);
      for (let n = 1; n < at; n++) s.put(n, 'x', {});
      s.meter = 'Answered from ' + s.found.size + ' of 4 places';
      s.beat(at === 1 ? 'No trip at all.' : 'Copies stay at each stop on the way back.', { move: [at, 0], carry: 'item', land: 'good', result: s.result(at < 3, true, times[at]) });
      if (s.found.size >= 3) s.done = true;
    },
    aside(s, id) {
      const plan = ['look', 'ask', 'save', 'reply', 'look', 'reply'];
      const hints = ['Start by looking in the {near}.', 'The {near} was empty. Who has the original?', 'You have it now. Keep a copy before you go on.', 'All set. Send the answer.', 'A new request. Look in the {near} first.', 'You found it. Send the answer.'];
      if (id !== plan[s.step]) { s.beat(hints[s.step], { wrong: true }); return; }
      const second = s.step >= 4;
      if (id === 'look') s.beat(second ? 'It is in the {near} this time.' : 'Nothing in the {near}.', { move: [0, 1], carry: 'ask', land: second ? 'good' : 'miss' });
      if (id === 'ask') { s.beat('Off to the {far}.', { move: [0, 2], carry: 'ask' }); s.beat('Got the {item}.', { move: [2, 0], carry: 'item', land: 'ok' }); }
      if (id === 'save') { s.put(1, 'x', {}); s.beat('A copy goes in the {near}.', { move: [0, 1], carry: 'item', land: 'good' }); }
      if (id === 'reply') s.beat(second ? 'Done, with no trip to the {far}.' : 'Done. Now the same request comes in again.', { land: 'good', at: 0, result: s.result(second) });
      s.step++;
      if (s.step === plan.length) { s.done = true; s.step = 4; }
    },
    etag(s, id) {
      if (id === 'wait') { s.wait(30); return; }
      if (id === 'change') { s.version++; s.tags[2] = 'v' + s.version; s.beat('The {far} has a new version.', { land: 'change', at: 2 }); return; }
      const e = s.get(1, 'x');
      if (s.mode === 'ask' && e && s.old(e)) {
        const same = e.text === 'v' + s.version;
        s.beat('This copy is old. It may still be right.', { move: [0, 1], carry: 'ask', land: 'miss' });
        s.beat('Ask the {far}: has it changed?', { move: [1, 2], carry: 'ask' });
        s.put(1, 'x', { text: 'v' + s.version, ttl: 10, until: s.now + 10 });
        s.beat(same ? 'No change. The copy is good again.' : 'It changed. Here is the new one.', { move: [2, 1], carry: same ? 'note' : 'item', land: 'good' });
        s.beat('', { move: [1, 0], carry: 'item', land: 'good', result: s.result(same, true, same ? s.words.check : undefined) });
        if (same) s.done = true;
        return;
      }
      s.read('x', { ttl: 10, text: 'v' + s.version });
    },
  };
});

/* ---- js/core/lab/rules-freshness.js ---- */
/** Rules about freshness and names. */
JB.module('pg.caching.parts.LabRulesFreshness', (JB) => {
  const { price, victim, mark } = JB.require('pg.caching.parts.LabKit');

  return {
    clear(s, id) {
      if (id === 'change') {
        s.version++; s.tags[2] = price(s.version);
        if (s.mode === 'delete') { s.beat('The price is now ' + price(s.version) + '.', { land: 'change', at: 2 }); s.drop(1, 'x'); s.beat('The old copy goes in the bin.', { move: [2, 1], carry: 'bin', land: 'miss' }); }
        else s.beat('The price is now ' + price(s.version) + '. The {near} still says ' + s.get(1, 'x').text + '.', { land: 'change', at: 2 });
        return;
      }
      const e = s.get(1, 'x');
      if (e && e.text !== price(s.version)) {
        s.beat('Look in the {near}.', { move: [0, 1], carry: 'ask' });
        s.beat('It says ' + e.text + '. That is wrong. It is ' + price(s.version) + ' now.', { move: [1, 0], carry: 'item', land: 'bad', result: s.result(true, false) });
        return;
      }
      s.read('x', { text: price(s.version) });
      if (s.version > 1) s.done = true;
    },
    full(s, key) {
      const [name, icon] = s.item(key);
      const e = s.get(1, key);
      s.seq++;
      if (e) {
        e.used = s.seq; e.count++; mark(s);
        s.beat('Look in the {near}.', { move: [0, 1], carry: 'ask', land: 'good' });
        s.beat('There it is.', { move: [1, 0], carry: 'item', icon, land: 'good', result: s.result(true) });
        return;
      }
      s.beat('Look in the {near}.', { move: [0, 1], carry: 'ask', land: 'miss' });
      const out = victim(s);
      if (out) { s.drop(1, out.key); mark(s); s.beat('No space left. The ' + s.item(out.key)[0] + ' has to go.', { land: 'miss', at: 1 }); }
      s.put(1, key, { icon, used: s.seq, added: s.seq, count: 1 }); mark(s);
      s.beat('The ' + name + ' comes from the {far} and takes a space.', { move: [2, 1], carry: 'item', icon });
      s.beat('', { move: [1, 0], carry: 'item', icon, land: 'ok', result: s.result(false) });
      if (out) s.done = true;
    },
    swr(s, id) {
      if (id === 'wait') { s.wait(30); return; }
      const e = s.get(1, 'x');
      if (s.mode === 'swr' && e && s.old(e)) {
        s.beat('A little old, but good enough.', { move: [0, 1], carry: 'ask' });
        s.beat('Here you go, right away.', { move: [1, 0], carry: 'item', land: 'good', result: s.result(true) });
        s.beat('Meanwhile, ask the {far} for a fresh one.', { move: [1, 2], carry: 'ask' });
        s.put(1, 'x', { ttl: 10, until: s.now + 10 });
        s.beat('Fresh {item}, ready for next time.', { move: [2, 1], carry: 'item', land: 'good' });
        s.done = true;
        return;
      }
      s.read('x', { ttl: 10 });
    },
    names(s, id) {
      if (id === 'change') { s.version++; s.tags[2] = 'v' + s.version; s.beat('Version ' + s.version + ' is out.', { land: 'change', at: 2 }); return; }
      const key = s.mode === 'new' ? 'v' + s.version : 'x', e = s.get(1, key);
      if (e && e.text !== 'v' + s.version) {
        s.beat('Same name, so take the copy in the {near}.', { move: [0, 1], carry: 'ask' });
        s.beat('But that is still ' + e.text + '.', { move: [1, 0], carry: 'item', land: 'bad', result: s.result(true, false) });
        return;
      }
      if (s.version > 1) s.done = true;
      s.read(key, { text: 'v' + s.version });
      if (s.version > 1 && s.beats.length > 2) s.beats[1].say = s.text('Nothing here with the new name. Off to the {far}.');
    },
  };
});

/* ---- js/core/lab/rules-pressure.js ---- */
/** Rules about writing and crowds. */
JB.module('pg.caching.parts.LabRulesPressure', () => {
  return {
    write(s, id) {
      const waiting = () => [...(s.stores[1] ? s.stores[1].values() : [])].filter((e) => e.note);
      const tag = () => { s.tags[2] = s.saved + ' saved'; };
      if (id === 'save') {
        const key = 'n' + (++s.seq);
        if (s.stores[1] && s.stores[1].size >= 3) s.drop(1, [...s.stores[1].values()].filter((e) => !e.note).map((e) => e.key)[0] || s.stores[1].keys().next().value);
        s.put(1, key, { note: s.mode === 'later' ? 'only here' : '' });
        if (s.mode === 'later') { s.beat('Written in the {near}. That was quick.', { move: [0, 1], carry: 'item', land: 'good', result: s.result(true) }); return; }
        s.beat('Written in the {near}…', { move: [0, 1], carry: 'item' });
        s.saved++; tag();
        s.beat('…and in the {far}. Slower, but safe.', { move: [1, 2], carry: 'item', land: 'good', result: s.result(false) });
        return;
      }
      if (id === 'send') {
        const list = waiting();
        if (!list.length) { s.beat('Nothing is waiting to be sent.', { wrong: true }); return; }
        list.forEach((e) => { e.note = ''; }); s.saved += list.length; tag();
        s.beat('Now it is in the {far} too.', { move: [1, 2], carry: 'item', n: list.length, land: 'good' });
        return;
      }
      const lost = waiting().length;
      if (!s.stores[1] || !s.stores[1].size) { s.beat('The {near} is empty. Save something first.', { wrong: true }); return; }
      s.drop(1);
      if (lost) { s.beat('The {near} is gone, and the {item} with it.', { land: 'bad', at: 1 }); return; }
      s.beat('The {near} is gone, but the {far} still has the {item}.', { land: 'miss', at: 1 });
      s.done = true;
    },
    private(s, who) {
      const name = who === 'asha' ? 'Asha' : 'Ben', other = who === 'asha' ? 'Ben' : 'Asha';
      const e = s.get(1, 'x');
      if (s.mode === 'shared' && e) {
        const own = e.text === name;
        s.beat(name + ' looks in the {near}.', { move: [0, 1], carry: 'ask', land: own ? 'good' : '' });
        s.beat(own ? name + ' gets the right {item}.' : name + ' gets ' + other + '’s {item}!', { move: [1, 0], carry: 'item', land: own ? 'good' : 'bad', result: s.result(true, own) });
        return;
      }
      s.beat(name + ' asks the {far}.', { move: [0, 2], carry: 'ask' });
      if (s.mode === 'shared') { s.put(1, 'x', { text: name }); s.beat('A copy stays in the {near} for anyone.', { move: [2, 1], carry: 'item' }); s.beat('', { move: [1, 0], carry: 'item', land: 'ok', result: s.result(false) }); return; }
      s.beat(name + ' gets the right {item}. No shared copy is kept.', { move: [2, 0], carry: 'item', land: 'good', result: s.result(false) });
      s.own.add(who);
      if (s.own.size === 2) s.done = true;
    },
    crowd(s) {
      s.reset();
      const count = (n) => { s.trips = n; s.meter = 'Trips to the {far}: ' + n; };
      const renew = () => s.put(1, 'x', { ttl: 60, until: s.now + 60 });
      if (s.mode === 'early') {
        s.beat('Almost out of time. One trip renews it early.', { move: [1, 2], carry: 'ask' });
        count(1); renew();
        s.beat('A fresh copy is ready before anyone needs it.', { move: [2, 1], carry: 'item', land: 'good' });
        s.beat('100 arrive…', { move: [0, 1], carry: 'ask', n: 100, land: 'good' });
        s.beat('…and nobody waits.', { move: [1, 0], carry: 'item', n: 100, land: 'good', result: s.result(true) });
        s.done = true;
        return;
      }
      s.beat('100 arrive, and the copy has just run out.', { move: [0, 1], carry: 'ask', n: 100, land: 'miss' });
      if (s.mode === 'none') {
        count(100);
        s.beat('All 100 go to the {far} at once.', { move: [1, 2], carry: 'ask', n: 100, land: 'bad' });
        renew();
        s.beat('The {far} struggles, and everyone waits.', { move: [2, 0], carry: 'item', n: 100, land: 'bad', result: Object.assign(s.result(false, false, s.words.jam), { problem: 'far too slow' }) });
        return;
      }
      count(1);
      s.beat('One goes. The other 99 wait here.', { move: [1, 2], carry: 'ask' });
      renew();
      s.beat('One trip, one fresh copy.', { move: [2, 1], carry: 'item', land: 'good' });
      s.beat('Everyone gets theirs.', { move: [1, 0], carry: 'item', n: 100, land: 'good', result: s.result(false) });
      s.done = true;
    },
  };
});

/* ---- js/core/lab/rules-scale.js ---- */
/** Rules about space and many servers. */
JB.module('pg.caching.parts.LabRulesScale', (JB) => {
  const { LETTERS } = JB.require('pg.caching.parts.LabKit');

  return {
    spread(s) {
      s.reset();
      let peak = 0;
      const refill = (keys) => keys.forEach((k) => s.put(1, k, { icon: s.item(k)[1], ttl: 60, until: s.now + 60 }));
      for (let t = 10; t <= 60; t += 10) {
        s.now = t;
        const gone = LETTERS.filter((k) => s.old(s.get(1, k)));
        if (!gone.length) { if (t === 50) s.beat('Everything looks fine…', { clock: true }); continue; }
        peak = Math.max(peak, gone.length);
        s.meter = 'Most trips at once: ' + peak;
        if (gone.length > 1) { s.beat('All six run out together.', { clock: true, land: 'miss', at: 1 }); s.beat('Six trips at once.', { move: [1, 2], carry: 'ask', n: gone.length, land: 'bad' }); }
        refill(gone);
        s.beat(gone.length > 1 ? 'The {far} gets through it, slowly.' : t === 10 ? 'One runs out. One trip.' : t === 60 ? 'Same work, never a rush.' : 'Then another. One trip.', { move: [2, 1], carry: 'item', icon: s.item(gone[0])[1], n: gone.length, land: 'good' });
      }
      if (peak <= 2) s.done = true;
    },
    missing(s) {
      const e = s.get(1, 'x');
      if (e) {
        s.beat('Look in the {near}. There is a note.', { move: [0, 1], carry: 'ask', land: 'good' });
        s.beat('“There is no {item}.” No trip needed.', { move: [1, 0], carry: 'note', land: 'good', result: s.result(true) });
        s.done = true;
        return;
      }
      s.beat('Nothing in the {near}.', { move: [0, 1], carry: 'ask', land: 'miss' });
      s.trips++; s.meter = 'Trips to the {far}: ' + s.trips;
      s.beat('Off to the {far}.', { move: [1, 2], carry: 'ask' });
      if (s.mode === 'remember') { s.put(1, 'x', { icon: 'fa-ban', text: 'none' }); s.beat('There is none. Leave a note in the {near}.', { move: [2, 1], carry: 'note' }); s.beat('', { move: [1, 0], carry: 'note', land: 'ok', result: s.result(false) }); return; }
      s.beat('There is none. Nothing is saved.', { move: [2, 0], carry: 'note', land: 'ok', result: s.result(false) });
    },
    servers(s) {
      s.reset();
      // Before: item i lives on i % 2. "split" re-divides by 3. The ring gives the newcomer a third of the items and leaves the rest alone.
      const goes = (i) => (s.mode === 'split' ? i % 3 : i % 3 === 2 ? 2 : i % 2);
      s.off = [];
      s.beat('A third one arrives.', { land: 'good', at: 3 });
      let moved = 0;
      for (let from = 0; from < 2; from++) for (let to = 0; to < 3; to++) {
        const items = Array.from({ length: 12 }, (_, i) => i).filter((i) => i % 2 === from && goes(i) === to && from !== to);
        if (!items.length) continue;
        items.forEach((i) => { s.drop(1 + from, 'k' + i); s.put(1 + to, 'k' + i, { icon: '', text: String(i + 1) }); });
        moved += items.length;
        s.meter = 'Moved: ' + moved + ' of 12';
        s.beat(items.length + ' move from ' + 'AB'[from] + ' to ' + 'ABC'[to] + '.', { move: [1 + from, 1 + to], carry: 'box', n: items.length });
      }
      s.beat(moved > 4 ? 'Most things moved. For a while, nobody finds them.' : 'Most things stayed where they were.', { land: moved > 4 ? 'bad' : 'good', at: 3 });
      if (moved <= 4) s.done = true;
    },
  };
});

/* ---- js/core/lab.js ---- */
/**
 * Sim: the caching lessons' logic, on top of course.Sim. Node 0 is the person or
 * app and the last node is the original source. Times are illustrative.
 */
JB.module('pg.caching.Sim', (JB) => {
  const { WORDS, ITEMS } = JB.require('pg.caching.lessons');
  const Base = JB.require('course.Sim');
  const { price, mark, LETTERS } = JB.require('pg.caching.parts.LabKit');

  class Sim extends Base {
    static get config() { return { words: WORDS, seed: SEED, rules: RULES }; }
    start() { this.version = 1; this.tries = 0; this.hits = 0; this.trips = 0; this.found = new Set(); }
    setMode(mode) { super.setMode(mode); if (this.lesson.id === 'full') mark(this); }
    item(key) { const all = (this.view === 'story' && this.lesson.items) || ITEMS[this.view]; return all[key] || all.a; }
    get icon() { return (this.lesson.icon || {})[this.view] || this.item('a')[1]; }
    result(fast, ok, label) { return { fast, ok: ok !== false, label: label || (fast ? this.words.fast : this.words.slow) }; }

    /** The everyday read: look nearby, else make the long trip and keep a copy. */
    read(key, o) {
      const opt = Object.assign({ ttl: 0, icon: this.icon, name: this.words.item, text: '' }, o);
      const e = this.get(1, key), was = !!e && this.old(e);
      this.tries++;
      if (e && !was) {
        this.hits++;
        if (opt.meter) this.meter = opt.meter(this);
        this.beat('Look in the {near}.', { move: [0, 1], carry: 'ask', land: 'good' });
        this.beat('There it is. No trip to the {far}.', { move: [1, 0], carry: 'item', icon: opt.icon, land: 'good', result: this.result(true) });
        return 'hit';
      }
      this.trips++;
      this.beat('Look in the {near}.', { move: [0, 1], carry: 'ask', land: 'miss' });
      this.beat(was ? 'This one is too old. Off to the {far}.' : 'Not there. Off to the {far}.', { move: [1, 2], carry: 'ask' });
      this.put(1, key, { icon: opt.icon, text: opt.text, ttl: opt.ttl, until: opt.ttl ? this.now + opt.ttl : Infinity });
      if (opt.meter) this.meter = opt.meter(this);
      this.beat('Back with the ' + opt.name + '. A copy stays in the {near}.', { move: [2, 1], carry: 'item', icon: opt.icon });
      this.beat('', { move: [1, 0], carry: 'item', icon: opt.icon, land: 'ok', result: this.result(false) });
      return was ? 'expired' : 'miss';
    }

    wait(seconds) { this.now += seconds; this.beat(this.view === 'story' ? 'Time passes.' : seconds + ' seconds pass.', { clock: true }); }
  }

  /** Starting pictures. */
  const SEED = {
    what(s) { if (s.mode === 'off') s.off = [1]; },
    fresh(s) { s.stores[1] = new Map(); },
    etag(s) { s.tags[2] = 'v1'; },
    clear(s) { s.put(1, 'x', { text: price(1) }); s.tags[2] = price(1); },
    swr(s) { s.put(1, 'x', { ttl: 10, until: 10 }); },
    names(s) { s.put(1, s.mode === 'new' ? 'v1' : 'x', { text: 'v1' }); s.tags[2] = 'v1'; },
    write(s) { s.saved = 0; s.tags[2] = '0 saved'; },
    private(s) { s.own = new Set(); },
    crowd(s) { s.put(1, 'x', { ttl: 60, until: s.mode === 'early' ? 6 : 0 }); s.meter = 'Trips to the {far}: 0'; },
    spread(s) { LETTERS.forEach((k, i) => { const life = s.mode === 'same' ? 60 : (i + 1) * 10; s.put(1, k, { icon: s.item(k)[1], ttl: 60, until: life }); }); s.meter = 'Most trips at once: 0'; },
    missing(s) { s.meter = 'Trips to the {far}: 0'; },
    servers(s) { s.off = [3]; for (let i = 0; i < 12; i++) s.put(1 + (i % 2), 'k' + i, { icon: '', text: String(i + 1) }); s.meter = 'Moved: 0 of 12'; },
  };

  const RULES = {
    ...JB.require('pg.caching.parts.LabRulesBasics'),
    ...JB.require('pg.caching.parts.LabRulesFreshness'),
    ...JB.require('pg.caching.parts.LabRulesPressure'),
    ...JB.require('pg.caching.parts.LabRulesScale'),
  };

  return Sim;
});

/* ---- js/core/traffic/kit.js ---- */
/** Shared by the parts of traffic.js. */
JB.module('pg.caching.parts.TrafficKit', () => {
  const KEYS = ['home:feed', 'product:42', 'user:1001', 'cart:1001', 'product:7', 'user:2044', 'search:shoes', 'product:99'];

  return { KEYS };
});

/* ---- js/core/traffic/source.js ---- */
/** The source behind the caches. */
JB.module('pg.caching.parts.TrafficSource', (JB) => {
  const { KEYS } = JB.require('pg.caching.parts.TrafficKit');

  class TrafficSource {
    newBucket(t) { return { t, requests: 0, hits: 0, source: 0, stale: 0, ms: [] }; }
    jitter(ms) { return ms * (0.75 + this.rng() * 0.6); }
    /** The source slows down as reads queue up. */
    sourceMs() { return this.jitter((this.p.cost || (this.ui ? 180 : 60)) * (1 + Math.min(2, Math.max(0, this.inflight.length - 6) / 12))); }

    pick() {
      const r = this.rng();
      if (this.p.hot && r < this.p.hot) return this.names[0];
      if (this.p.scan && (this.now % 4) < 1.2) return this.names[this.walk++ % this.names.length];             // a batch job walks every key
      return this.names[Math.floor(Math.pow(this.rng(), 2.2) * this.names.length)];                          // a few keys are popular
    }

    /** Start a read at the source; the cache is filled when it completes. */
    fetch(key, name, user) {
      const ms = this.sourceMs();
      this.inflight.push({ key, readyAt: this.now + ms / 1000, version: this.versions.get(name), user });
      this.bucket.source++;
      return ms;
    }

    settle() {
      this.inflight = this.inflight.filter((f) => {
        if (f.readyAt > this.now) return true;
        if (this.mode !== this.p.off) {
          if (this.p.edge) this.edge.set(f.key, f.version, this.now, this.p.ttl);
          if (f.user != null) this.users[f.user].set(f.key, f.version, this.now, this.p.ttl);
        }
        return false;
      });
    }

    write() {
      const name = this.ui ? '/app.js' : KEYS[Math.floor(this.rng() * 3)];
      this.versions.set(name, this.versions.get(name) + 1);
      if (!this.p.writes) return null;
      if (this.mode === 'delete') this.edge.delete(name);
      if (this.mode === 'through') this.edge.set(name, this.versions.get(name), this.now, this.p.ttl);
      return name;
    }
  }

  return TrafficSource;
});

/* ---- js/core/traffic/requests.js ---- */
/** One request on its way. */
JB.module('pg.caching.parts.TrafficRequests', (JB) => {
  const Cache = JB.require('pg.caching.Cache');
  const TrafficSource = JB.require('pg.caching.parts.TrafficSource');

  class TrafficRequests extends TrafficSource {
    request() {
      const p = this.p, name = this.pick();
      const user = p.browser ? Math.floor(this.rng() * this.users.length) : null;
      const version = this.versions.get(name);
      const key = this.mode === p.hashed ? name + '?h=' + version : name;
      const ev = { t: this.now, method: 'GET', path: key, status: 200, cache: 'MISS', node: 2, ms: 0, stale: false };
      const done = (cache, node, ms, seen) => {
        Object.assign(ev, { cache, node, ms: Math.max(1, Math.round(ms)), stale: seen < version });
        const b = this.bucket;
        b.requests++; b.ms.push(ev.ms);
        if (cache !== 'MISS' && cache !== 'BYPASS') b.hits++;
        if (ev.stale) b.stale++;
        return ev;
      };
      if (this.mode === p.off) return done('BYPASS', 2, this.fetch(key, name, user), version);

      const own = user != null ? this.users[user].get(key) : null;
      if (Cache.fresh(own, this.now)) return done('BROWSER', 0, this.jitter(2), own.version);

      const entry = p.edge ? this.edge.get(key) : own;
      const nearMs = this.jitter(this.ui ? 24 : 2);
      const keep = (v) => { if (user != null) this.users[user].set(key, v, this.now, p.ttl); };
      const busy = this.inflight.find((f) => f.key === key);

      if (p.edge && Cache.fresh(entry, this.now)) {
        if (this.mode === p.early && entry.expiresAt - this.now < 1.2 && !busy) this.fetch(key, name, null);
        keep(entry.version);
        return done('HIT', 1, nearMs, entry.version);
      }
      if (entry && this.mode === p.etag && entry.version === version) {
        keep(version); ev.status = 304;
        this.bucket.source++;
        return done('REVALIDATED', 2, this.sourceMs() * 0.45, version);
      }
      if (entry && this.mode === p.swr && this.now - entry.expiresAt < 30) {
        if (!busy) this.fetch(key, name, null);
        keep(entry.version);
        return done('STALE', 1, nearMs, entry.version);
      }
      if (busy && this.mode === p.lock) return done('WAIT', 1, (busy.readyAt - this.now) * 1000 + nearMs, busy.version);
      return done('MISS', 2, this.fetch(key, name, user) + (p.edge ? nearMs : 0), version);
    }
  }

  return TrafficRequests;
});

/* ---- js/core/traffic.js ---- */
/**
 * Traffic: a live, simulated production load for the current lesson and mode.
 * Many users send requests through real Cache instances; misses take time at the
 * source, concurrent misses pile up (a stampede) and writes make copies stale.
 * Pure: advance it with step(seconds) and pass a seeded rng for repeatable runs.
 */
JB.module('pg.caching.Traffic', (JB) => {
  const Cache = JB.require('pg.caching.Cache');
  const { KEYS } = JB.require('pg.caching.parts.TrafficKit');
  const TrafficRequests = JB.require('pg.caching.parts.TrafficRequests');

  const FILES = ['/index.html', '/app.js', '/app.css', '/img/hero.webp', '/api/products', '/fonts/inter.woff2'];
  const LESSONS = {
    'browser-cache': { ttl: 6, browser: true, off: 'no-store' },
    revalidation: { ttl: 4, browser: true, etag: 'etag', change: 9 },
    swr: { ttl: 4, browser: true, edge: true, swr: 'swr', change: 9 },
    'cache-busting': { ttl: 3600, browser: true, edge: true, change: 14, hashed: 'hashed' },
    'cache-aside': { ttl: 8, edge: true, off: 'off' },
    invalidation: { ttl: 10, edge: true, change: 1.5, writes: true },
    eviction: { ttl: 3600, edge: true, capacity: 3, scan: true },
    stampede: { ttl: 5, edge: true, off: 'off', lock: 'lock', early: 'early', hot: 0.8, cost: 600 }, // an expensive query
  };

  class Traffic extends TrafficRequests {
    constructor(lessonId, mode, opts) {
      super();
        this.rng = (opts && opts.rng) || Math.random;
      this.rate = (opts && opts.rate) || 60;
      this.configure(lessonId, mode);
    }

    configure(lessonId, mode) {
      const p = LESSONS[lessonId];
      if (!p) throw new RangeError('Unknown lesson "' + lessonId + '"');
      this.id = lessonId; this.mode = mode; this.p = p;
      this.ui = !!p.browser;
      this.names = this.ui ? FILES : KEYS;
      this.now = 0; this.debt = 0; this.walk = 0; this.nextAge = 1; this.nextChange = p.change || Infinity;
      this.versions = new Map(this.names.map((n) => [n, 1]));
      this.users = Array.from({ length: 8 }, () => new Cache());
      this.edge = new Cache(p.capacity ? { capacity: p.capacity, policy: mode, remember: mode === 'lfu' } : {});
      this.inflight = [];
      this.history = [];
      this.bucket = this.newBucket(0);
    }

    /** Advance the clock; returns the events that happened. */
    step(dt) {
      const events = [];
      const slice = 0.05;
      for (let left = Math.min(dt, 2); left > 1e-9; left -= slice) {
        const d = Math.min(slice, left);
        this.now += d;
        this.settle();
        if (this.now >= this.nextAge) { this.nextAge += 1; const f = this.edge.freq; if (f) f.forEach((n, k) => f.set(k, n * 0.7)); } // LFU counts fade
        if (this.now >= this.nextChange) {
          this.nextChange += this.p.change;
          const name = this.write();
          if (name) events.push({ t: this.now, method: 'PUT', path: name, status: 200, cache: 'WRITE', node: 2, ms: Math.round(this.jitter(40)), stale: false });
        }
        this.debt += this.rate * d;
        for (; this.debt >= 1; this.debt--) events.push(this.request());
        if (this.now - this.bucket.t >= 1) {
          this.history.push(this.bucket);
          if (this.history.length > 60) this.history.shift();
          this.bucket = this.newBucket(this.now);
        }
      }
      return events;
    }

    /** Figures over the last `seconds` full seconds. */
    metrics(seconds) {
      const rows = this.history.slice(-(seconds || 5));
      const sum = (k) => rows.reduce((a, b) => a + b[k], 0);
      const ms = rows.flatMap((b) => b.ms).sort((a, b) => a - b);
      const n = sum('requests'), span = rows.length || 1;
      return {
        rps: Math.round(n / span),
        hit: n ? Math.round((sum('hits') / n) * 100) : 0,
        p95: ms.length ? ms[Math.floor(ms.length * 0.95)] : 0,
        source: Math.round(sum('source') / span),
        stale: n ? Math.round((sum('stale') / n) * 100) : 0,
      };
    }

    contents() { return (this.p.edge ? this.edge : this.users[0]).entries(this.now); }
  }
  return Traffic;
});

/* ---- js/ui/scene/kit.js ---- */
/** Shared by the parts of scene.js. */
JB.module('pg.caching.parts.SceneKit', () => {
  const URLS = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'https://unpkg.com/three@0.170.0/build/three.module.js'];
  const X = [-5.4, 0, 5.4];
  const POOL = 260;

  return { URLS, X, POOL };
});

/* ---- js/ui/scene/models.js ---- */
/** Things on the table: servers, boards, cables. */
JB.module('pg.caching.parts.SceneModels', (JB) => {
  const Component = JB.require('core.Component');
  const { X } = JB.require('pg.caching.parts.SceneKit');

  class SceneModels extends Component {
    mesh(parent, geo, color, x, y, z, extra) {
      const T = this.T;
      const m = new T.Mesh(geo, new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.42, metalness: 0.3 }, extra)));
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m);
      return m;
    }

    plinth(g) {
      const T = this.T;
      this.mesh(g, new T.CylinderGeometry(1.75, 1.85, 0.16, 64), '#111a30', 0, 0.08, 0);
      const ring = this.mesh(g, new T.TorusGeometry(1.76, 0.022, 8, 96), '#000000', 0, 0.17, 0, { emissive: '#3b82f6', emissiveIntensity: 1.6 });
      ring.rotation.x = Math.PI / 2; g.userData.ring = ring;
    }

    /** A server unit with a row of activity lights. */
    server(g, y, accent) {
      const T = this.T;
      this.mesh(g, new T.BoxGeometry(1.7, 0.34, 1.1), '#46557a', 0, y, 0);
      this.mesh(g, new T.BoxGeometry(0.5, 0.05, 0.02), accent, -0.5, y, 0.56, { emissive: accent, emissiveIntensity: 0.8 });
      for (let i = 0; i < 6; i++) this.leds.push(this.mesh(g, new T.BoxGeometry(0.05, 0.05, 0.02), '#000000', 0.2 + i * 0.1, y, 0.56, { emissive: '#34d399' }));
    }

    /** A canvas texture plane; draw(ctx, w, h) repaints it. */
    board(w, h, px) {
      const T = this.T;
      const canvas = document.createElement('canvas');
      canvas.width = px; canvas.height = Math.round((px * h) / w);
      const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
      return { mesh, ctx: canvas.getContext('2d'), tex, w: canvas.width, h: canvas.height };
    }

    panel(x) { const b = this.board(3.3, 1.5, 512); b.mesh.position.set(x, 3.85, -0.4); this.scene.add(b.mesh); return b; }

    cable(a, b, z) {
      const T = this.T;
      const from = new T.Vector3(X[a] + 1.1, 0.4, z < 0 ? -0.9 : 0.4), to = new T.Vector3(X[b] - 1.1, 0.4, z < 0 ? -0.9 : 0.4);
      const mid = from.clone().lerp(to, 0.5); mid.y = z < 0 ? 4.0 : 1.4; mid.z = z;
      const curve = new T.QuadraticBezierCurve3(from, mid, to);
      this.scene.add(new T.Mesh(new T.TubeGeometry(curve, 48, 0.018, 6), new T.MeshBasicMaterial({ color: '#26365f' })));
      return curve;
    }
  }

  return SceneModels;
});

/* ---- js/ui/scene/set.js ---- */
/** Loading and building the set. */
JB.module('pg.caching.parts.SceneSet', (JB) => {
  const { X, URLS, POOL } = JB.require('pg.caching.parts.SceneKit');
  const SceneModels = JB.require('pg.caching.parts.SceneModels');

  class SceneSet extends SceneModels {
    async load(urls) {
      for (const url of urls || URLS) {
        try { this.T = await import(url); break; } catch (e) { this.T = null; }
      }
      if (!this.T || !this.mounted) return false;
      try { this.build(); } catch (e) { this.T = null; return false; }
      return true;
    }

    build() {
      const T = this.T;
      this.renderer = new T.WebGLRenderer({ antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.renderer.toneMapping = T.ACESFilmicToneMapping;
      this.el.appendChild(this.renderer.domElement);
      this.addCleanup(() => { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); });
      this.scene = new T.Scene();
      this.scene.background = new T.Color('#080b14');
      this.scene.fog = new T.Fog('#080b14', 22, 48);
      this.camera = new T.PerspectiveCamera(32, 2, 0.1, 100);
      this.scene.add(new T.HemisphereLight('#dbe4ff', '#1a2238', 2.6));
      const sun = new T.DirectionalLight('#ffffff', 2.2);
      sun.position.set(3, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6 });
      this.scene.add(sun);
      const fill = new T.DirectionalLight('#7aa2ff', 1.4); fill.position.set(-7, 3, 5); this.scene.add(fill);

      const floor = new T.Mesh(new T.PlaneGeometry(60, 40), new T.MeshStandardMaterial({ color: '#0b1020', roughness: 0.6, metalness: 0.4 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
      const grid = new T.GridHelper(60, 60, '#1c2744', '#141c33'); grid.position.y = 0.005; this.scene.add(grid);

      this.machines = [new T.Group(), new T.Group(), new T.Group()];
      this.machines.forEach((g, i) => { g.position.x = X[i]; g.scale.setScalar(1.18); this.scene.add(g); this.plinth(g); });
      this.panels = [0, 1, 2].map((i) => this.panel(X[i]));
      this.cables = [this.cable(0, 1, 1.0), this.cable(1, 2, 1.0), this.cable(0, 2, -1.9)];

      const dotGeo = new T.SphereGeometry(0.075, 8, 8);
      this.pool = Array.from({ length: POOL }, () => {
        const m = new T.Mesh(dotGeo, new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
        const halo = new T.Mesh(dotGeo, new T.MeshBasicMaterial({ transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
        halo.scale.setScalar(2.6); m.add(halo); m.visible = false; this.scene.add(m);
        return { m, halo, life: 0 };
      });
      this.cursor = 0; this.queue = []; this.leds = []; this.slots = []; this.clock = 0; this.parallax = 0;

      const ro = this.observe(new ResizeObserver(() => this.resize())); ro.observe(this.el);
      this.listen(this.el.parentElement, 'pointermove', (e) => { const r = this.el.getBoundingClientRect(); this.parallax = (e.clientX - r.left) / r.width - 0.5; });
      this.setTrack(this.ui !== false);
      this.resize();
      this.every((dt) => this.frame(dt));
    }

    resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h) return;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      const half = Math.tan((this.camera.fov * Math.PI) / 360);
      this.distance = Math.max(7.4 / (half * this.camera.aspect), 2.9 / half); // fit width and height
      this.scene.fog.near = this.distance + 4; this.scene.fog.far = this.distance + 34;
      this.camera.updateProjectionMatrix();
    }
  }

  return SceneSet;
});

/* ---- js/ui/scene/track.js ---- */
/** The road between the places, and its lights. */
JB.module('pg.caching.parts.SceneTrack', (JB) => {
  const SceneSet = JB.require('pg.caching.parts.SceneSet');

  class SceneTrack extends SceneSet {
    /** Build the machines for the UI track (laptop, CDN, origin) or backend (app, Redis, database). */
    setTrack(ui) {
      this.ui = ui;
      if (!this.machines) return;
      const T = this.T;
      this.leds = []; this.slots = []; this.globe = null; this.screen = null; this.discs = [];
      this.machines.forEach((g) => g.children.slice(2).forEach((c) => {
        g.remove(c);
        c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      }));
      const [client, cache, source] = this.machines;
      if (ui) {
        this.mesh(client, new T.BoxGeometry(2.3, 0.09, 1.4), '#8b95ab', 0, 0.3, 0.3);
        this.mesh(client, new T.BoxGeometry(2.0, 0.02, 0.8), '#1f2940', 0, 0.355, 0.15);
        const lid = new T.Group(); lid.position.set(0, 0.32, -0.4); lid.rotation.x = -0.16; client.add(lid);
        this.mesh(lid, new T.BoxGeometry(2.3, 1.45, 0.07), '#56648c', 0, 0.75, 0);
        this.screen = this.board(2.16, 1.3, 512); this.screen.mesh.position.set(0, 0.75, 0.042); lid.add(this.screen.mesh);
        const globe = new T.Group(); globe.position.y = 1.35; cache.add(globe);
        this.mesh(globe, new T.SphereGeometry(0.82, 40, 28), '#0f2a5c', 0, 0, 0, { emissive: '#0b1f4a', roughness: 0.6 });
        globe.add(new T.LineSegments(new T.WireframeGeometry(new T.SphereGeometry(0.835, 18, 12)), new T.LineBasicMaterial({ color: '#2f6fd6', transparent: true, opacity: 0.45 })));
        for (let i = 0; i < 14; i++) { // edge locations
          const v = new T.Vector3().setFromSphericalCoords(0.85, Math.acos(1 - (2 * (i + 0.5)) / 14), i * 2.4);
          this.leds.push(this.mesh(globe, new T.SphereGeometry(0.04, 8, 8), '#000000', v.x, v.y, v.z, { emissive: '#22d3ee' }));
        }
        this.globe = globe;
        for (let i = 0; i < 5; i++) this.server(source, 0.4 + i * 0.4, '#a78bfa');
      } else {
        for (let i = 0; i < 3; i++) this.server(client, 0.4 + i * 0.42, '#60a5fa');
        for (let i = 0; i < 3; i++) this.server(cache, 0.4 + i * 0.42, '#f43f5e');
        for (let i = 0; i < 3; i++) {
          this.mesh(source, new T.CylinderGeometry(0.9, 0.9, 0.46, 48), '#3d6690', 0, 0.45 + i * 0.56, 0);
          const r = this.mesh(source, new T.TorusGeometry(0.91, 0.028, 8, 64), '#000000', 0, 0.45 + i * 0.56, 0, { emissive: '#34d399', emissiveIntensity: 1.4 });
          r.rotation.x = Math.PI / 2; this.discs.push(r);
        }
      }
      // Memory slots on the front of the cache: one tile per possible entry.
      for (let i = 0; i < 8; i++) this.slots.push(this.mesh(cache, new T.BoxGeometry(0.3, 0.13, 0.06), '#151d31', -0.55 + (i % 4) * 0.37, 0.42 - Math.floor(i / 4) * 0.17, 1.66, { emissive: '#000000' }));
    }

    light(curve, color, reverse, delay, big) {
      if (this.queue.length < 400) this.queue.push({ curve, color, reverse, delay, big });
    }
  }

  return SceneTrack;
});

/* ---- js/ui/scene/packets.js ---- */
/** What travels along the road. */
JB.module('pg.caching.parts.ScenePackets', (JB) => {
  const SceneTrack = JB.require('pg.caching.parts.SceneTrack');

  const COLOR = { HIT: '#34d399', BROWSER: '#a7f3d0', WAIT: '#c4b5fd', MISS: '#60a5fa', BYPASS: '#60a5fa', REVALIDATED: '#22d3ee', STALE: '#fbbf24', WRITE: '#f472b6',
    request: '#93c5fd', response: '#34d399', refresh: '#fbbf24', invalidate: '#f87171' };

  class ScenePackets extends SceneTrack {
    /** Live figures on the three panels and the laptop screen. */
    update(names, lines, info) {
      if (!this.panels) return;
      this.panels.forEach((p, i) => {
        const c = p.ctx;
        c.clearRect(0, 0, p.w, p.h);
        c.fillStyle = 'rgba(17, 25, 48, 0.92)'; c.strokeStyle = '#33477a'; c.lineWidth = 3;
        c.beginPath(); c.roundRect(2, 2, p.w - 4, p.h - 4, 22); c.fill(); c.stroke();
        c.fillStyle = info.hot === i ? '#f87171' : '#34d399';
        c.beginPath(); c.arc(38, 50, 10, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f8fafc'; c.font = '700 40px "Plus Jakarta Sans", sans-serif'; c.fillText(names[i], 60, 64);
        c.font = '500 34px "JetBrains Mono", monospace'; c.fillStyle = '#a9b8e0';
        lines[i].forEach((t, k) => c.fillText(t, 30, 128 + k * 50));
        p.tex.needsUpdate = true;
      });
      this.hot = info.hot;
      this.slots.forEach((m, i) => {
        const e = info.entries[i];
        m.material.emissive.set(e ? (e.fresh ? '#10b981' : '#d97706') : '#000000');
      });
      if (this.screen) {
        const s = this.screen, c = s.ctx;
        c.fillStyle = '#f8fafc'; c.fillRect(0, 0, s.w, s.h);
        c.fillStyle = '#e2e8f0'; c.fillRect(0, 0, s.w, 44);
        c.fillStyle = '#64748b'; c.font = '500 22px "JetBrains Mono", monospace'; c.fillText('shop.example.com', 20, 30);
        c.fillStyle = info.stale ? '#f59e0b' : '#1447e6'; c.fillRect(20, 62, s.w - 40, 90);
        c.fillStyle = '#ffffff'; c.font = '800 32px "Plus Jakarta Sans", sans-serif'; c.fillText(info.stale ? 'Old version on screen' : 'Winter sale', 40, 118);
        c.fillStyle = '#cbd5e1';
        [0, 1, 2].forEach((k) => c.fillRect(20 + k * ((s.w - 40) / 3), 170, (s.w - 40) / 3 - 14, s.h - 190));
        s.tex.needsUpdate = true;
      }
    }

    /** Ambient traffic: draw a sample of the live requests. */
    stream(events) {
      if (!this.pool) return;
      events.slice(0, 5).forEach((e, i) => {
        if (e.cache === 'BROWSER') return;
        const path = e.cache === 'BYPASS' || e.cache === 'WRITE' || (!this.cdnUsed && e.node === 2) ? [2] : e.node === 1 ? [0] : [0, 1];
        path.forEach((n, k) => {
          this.light(this.cables[n], COLOR[e.cache], false, i * 0.02 + k * 0.55, false);
          if (k === path.length - 1) path.slice().reverse().forEach((m, j) => this.light(this.cables[m], COLOR[e.cache], true, i * 0.02 + path.length * 0.55 + j * 0.55, false));
        });
      });
    }

    /** Your own traced request: bigger, brighter lights, one hop after another. */
    play(hops) {
      if (!this.pool || JB.dom.prefersReducedMotion()) return;
      const step = hops.length > 8 ? 0.18 : 0.6;
      hops.forEach((h, i) => {
        const curve = this.cables[Math.abs(h.to - h.from) === 2 ? 2 : Math.min(h.from, h.to)];
        for (let k = 0; k < Math.min(h.count, 50); k++) this.light(curve, COLOR[h.kind], h.to < h.from, i * step + k * 0.012, true);
      });
    }

    clearPackets() { this.queue = []; (this.pool || []).forEach((p) => { p.life = 0; p.m.visible = false; }); }
  }

  return ScenePackets;
});

/* ---- js/ui/scene.js ---- */
/**
 * Scene: the running system in three.js. A client (laptop or app servers), a
 * cache (CDN edge globe or Redis nodes) and a source (origin rack or database),
 * joined by cables that carry one light per sampled request. Panels above each
 * machine show live figures. three.js comes from a pinned CDN URL; without it or
 * WebGL the page still works from the text panels.
 */
JB.module('pg.caching.Scene', (JB) => {
  const { URLS, POOL } = JB.require('pg.caching.parts.SceneKit');
  const ScenePackets = JB.require('pg.caching.parts.ScenePackets');

  class Scene extends ScenePackets {
    frame(dt) {
      const r = this.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      this.clock += dt;
      this.queue = this.queue.filter((q) => {
        q.delay -= dt;
        if (q.delay > 0) return true;
        const p = this.pool[this.cursor++ % POOL];
        Object.assign(p, q, { life: 0.55 });
        p.m.material.color.set(q.color); p.halo.material.color.set(q.color);
        p.m.scale.setScalar(q.big ? 1.8 : 0.9);
        return false;
      });
      this.pool.forEach((p) => {
        if (p.life <= 0) { p.m.visible = false; return; }
        p.life -= dt;
        const u = Math.max(0, Math.min(1, 1 - p.life / 0.55));
        p.curve.getPoint(p.reverse ? 1 - u : u, p.m.position);
        p.m.visible = true;
      });
      const calm = JB.dom.prefersReducedMotion();
      if (!calm) {
        if (this.globe) this.globe.rotation.y += dt * 0.25;
        if (Math.floor(this.clock * 8) !== this.blink) {
          this.blink = Math.floor(this.clock * 8);
          this.leds.forEach((l) => { l.material.emissiveIntensity = Math.random() < 0.55 ? 2 : 0.15; });
        }
      }
      this.discs.forEach((d) => d.material.emissive.set(this.hot === 2 ? '#f43f5e' : '#34d399'));
      this.machines.forEach((g, i) => g.userData.ring.material.emissive.set(this.hot === i ? '#f43f5e' : '#3b82f6'));
      const d = this.distance;
      this.camera.position.set((calm ? 0 : this.parallax) * 1.6, 1.9 + d * 0.27, d);
      this.camera.lookAt(0, 2.05, 0);
      this.renderer.render(this.scene, this.camera);
    }
  }
  Scene.URLS = URLS;
  return Scene;
});

/* ---- js/ui/monitor.js ---- */
/** LiveView: the last lesson. A running system in 3D, one choice, one slider and three numbers. */
JB.module('pg.caching.LiveView', (JB) => {
  const Component = JB.require('core.Component');
  const PLANS = [['off', 'No cache'], ['none', 'Cache'], ['lock', 'One goes, others wait'], ['early', 'Renew early']];
  const p95 = (b) => (b.ms.length ? b.ms.slice().sort((a, c) => a - c)[Math.floor(b.ms.length * 0.95)] : 0);
  const TILES = [
    { id: 'hit', name: 'Found in the cache', unit: '%', color: '--jb-success', max: 100, of: (b) => (b.requests ? (b.hits / b.requests) * 100 : 0) },
    { id: 'p95', name: 'Slowest visits', unit: ' ms', color: '--jb-warning', of: p95 },
    { id: 'source', name: 'Trips to the database', unit: ' a second', color: '--jb-pink', of: (b) => b.source },
  ];

  class LiveView extends Component {
    init() {
      const M = JB.pg.caching, qs = (s) => this.el.querySelector(s);
      this.el.innerHTML = '<div class="jb-seg cx-modes" role="group" aria-label="Plan">' + PLANS.map(([v, t]) => '<button type="button" data-plan="' + v + '" aria-pressed="' + (v === 'off') + '">' + t + '</button>').join('') + '</div>' +
        '<div class="cx-load"><label for="cx-load">Visits a second</label><input class="jb-range" id="cx-load" type="range" min="20" max="200" step="20" value="60"><output for="cx-load">60</output><button type="button" class="jb-btn sm" data-pause aria-pressed="false">Pause</button></div>' +
        '<div class="cx-live3d" data-webgl="loading"><div class="cx-canvas" aria-hidden="true"></div><p>The 3D view could not load. The numbers below still show what happens.</p></div>' +
        '<dl class="cx-tiles">' + TILES.map((t) => '<div data-tile="' + t.id + '"><dt>' + t.name + '</dt><dd>0</dd><canvas aria-hidden="true"></canvas></div>').join('') + '</dl>';
      this.traffic = new M.Traffic('stampede', 'off', { rate: 60 });
      for (let i = 0; i < 31; i++) this.traffic.step(2);
      this.live = true; this.since = 0; this.met = 0;

      this.scene = new M.Scene(qs('.cx-canvas')).mount();
      this.scene.cdnUsed = true; this.scene.ui = false;
      this.scene.load().then((ok) => { if (!this.mounted) return; qs('.cx-live3d').dataset.webgl = ok ? 'on' : 'off'; if (ok) this.paint(); });
      this.addCleanup(() => this.scene.destroy());

      this.listen(this.el, 'click', (e) => {
        const plan = e.target.closest('[data-plan]'), pause = e.target.closest('[data-pause]');
        if (plan) { this.traffic.mode = plan.dataset.plan; this.met = 0; JB.dom.qsa('[data-plan]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b === plan))); }
        if (pause) { this.live = !this.live; pause.textContent = this.live ? 'Pause' : 'Resume'; pause.setAttribute('aria-pressed', String(!this.live)); }
      });
      this.listen(qs('#cx-load'), 'input', (e) => { this.traffic.rate = Number(e.target.value); qs('output').textContent = e.target.value; this.met = 0; });

      this.every((dt) => {
        if (!this.live) return;
        const events = this.traffic.step(dt);
        if (!JB.dom.prefersReducedMotion()) this.scene.stream(events);
        this.since += dt;
        if (this.since < 0.3) return;
        const m = this.traffic.metrics(4);
        this.met = this.traffic.rate >= 120 && m.p95 < 50 ? this.met + this.since : 0;
        this.since = 0;
        this.paint();
        if (this.met > 2) this.emit('goal');
      });
      this.paint();
    }

    paint() {
      const t = this.traffic, m = t.metrics(4), css = getComputedStyle(document.documentElement);
      TILES.forEach((s) => {
        const tile = this.el.querySelector('[data-tile="' + s.id + '"]');
        tile.querySelector('dd').textContent = m[s.id] + s.unit;
        spark(tile.querySelector('canvas'), t.history.map(s.of), s.max, css.getPropertyValue(s.color).trim());
      });
      const entries = t.mode === 'off' ? [] : t.contents();
      this.scene.update(['Your app', 'Cache', 'Database'], [
        [m.rps + ' visits/s', 'slowest ' + m.p95 + ' ms'],
        t.mode === 'off' ? ['switched off', ''] : ['found ' + m.hit + '%', entries.filter((e) => e.fresh).length + ' fresh copies'],
        [m.source + ' trips/s', t.inflight.length + ' at once'],
      ], { entries, stale: false, hot: m.source > t.rate * 0.5 || t.inflight.length > 6 ? 2 : -1 });
    }
  }

  function spark(canvas, values, fixedMax, color) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || values.length < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const max = fixedMax || Math.max(10, ...values) * 1.15, x = (i) => w - (values.length - 1 - i) * (w / 59), y = (v) => h - 2 - (v / max) * (h - 4);
    c.beginPath(); values.forEach((v, i) => c.lineTo(x(i), y(v)));
    c.strokeStyle = c.fillStyle = color; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.lineTo(w, h); c.lineTo(x(0), h); c.globalAlpha = 0.12; c.fill(); c.globalAlpha = 1;
  }
  return LiveView;
});

/* ---- js/main.js ---- */
/** Caching course: composition root. The shared course kit does the rest. */
JB.dom.ready(() => {
  const M = JB.pg.caching;
  M.app = JB.course.start({
    key: 'jb.caching.course', name: 'Caching Course',
    title: 'Learn caching, one small step at a time',
    intro: 'Why some pages open at once and others make you wait. Start with {start}, finish by running a busy system.',
    lessons: M.lessons, Sim: M.Sim, Live: M.LiveView,
    hello: { say: 'You want {want}.', mode: 'on', actions: ['open', 'open'] },
  });
});
