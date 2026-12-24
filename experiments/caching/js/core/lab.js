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
