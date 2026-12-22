/**
 * Sim: the logic behind every lesson picture. `act(id)` returns beats, small
 * steps the stage plays one after another:
 *   { say, move: [from, to], carry, icon, n, land, result, snap }
 * Node 0 is the person or app and the last node is the original source. `snap`
 * is the whole picture after the beat, so the view never has to work anything
 * out. Pure and deterministic; times are illustrative.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.caching.Sim', function (JB) {
    const { WORDS, ITEMS } = JB.require('pg.caching.lessons');
    const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];

    class Sim {
      constructor(lesson, view, mode) {
        this.lesson = lesson;
        this.view = view || 'real';
        this.words = Object.assign({}, WORDS[this.view], (lesson.words || {})[this.view]);
        this.mode = mode || (lesson.modes ? lesson.modes[0][0] : null);
        this.reset();
      }

      reset() {
        this.now = 0; this.version = 1; this.tries = 0; this.hits = 0; this.trips = 0; this.seq = 0;
        this.stores = {}; this.tags = {}; this.off = []; this.meter = ''; this.found = new Set(); this.step = 0; this.done = false;
        const seed = SEED[this.lesson.id];
        if (seed) seed(this);
      }

      setMode(mode) {
        if (!(this.lesson.modes || []).some((m) => m[0] === mode)) throw new RangeError('Unknown mode "' + mode + '"');
        this.mode = mode;
        if (!this.lesson.keep) this.reset();
      }

      act(id) {
        const known = this.lesson.actions.some((a) => a[0] === id);
        if (!known) throw new RangeError('Unknown action "' + id + '"');
        this.beats = [];
        RULES[this.lesson.id](this, id);
        return { beats: this.beats, done: this.done };
      }

      /* ---------- helpers used by the rules ---------- */
      item(key) { return ITEMS[this.view][key] || ITEMS[this.view].a; }
      get icon() { return (this.lesson.icon || {})[this.view] || this.item('a')[1]; }
      text(s) { return s.replace(/\{(\w+)\}/g, (m, w) => (this.words[w] != null ? this.words[w] : m)); }
      beat(say, o) { this.beats.push(Object.assign({ say: this.text(say || ''), snap: this.snap() }, { icon: this.icon }, o)); }
      result(fast, ok, label) { return { fast, ok: ok !== false, label: label || (fast ? this.words.fast : this.words.slow) }; }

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

    const price = (v) => '$' + (8 + v * 2);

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

    /** Which entry leaves next, or null while there is space. */
    function victim(s) {
      const all = s.stores[1] ? [...s.stores[1].values()] : [];
      if (all.length < 3) return null;
      const rank = { lru: (e) => e.used, lfu: (e) => e.count * 1e6 + e.used, fifo: (e) => e.added }[s.mode];
      return all.sort((a, b) => rank(a) - rank(b))[0];
    }
    function mark(s) { const v = victim(s); (s.stores[1] || new Map()).forEach((e) => { e.note = e === v ? 'next out' : ''; }); }
    const baseSetMode = Sim.prototype.setMode;
    Sim.prototype.setMode = function (mode) { baseSetMode.call(this, mode); if (this.lesson.id === 'full') mark(this); };

    return Sim;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
