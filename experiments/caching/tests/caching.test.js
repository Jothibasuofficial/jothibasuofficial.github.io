const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb').load('caching');
const { lessons, Cache, Sim } = JB.pg.caching;
const lab = lessons.list.filter((l) => !l.live);

/** For each lesson: the mode and actions that reach the goal, and a way that does not. */
const PATHS = {
  what: [['on', 'open open'], ['off', 'open open open']],
  hit: [[null, 'a b a b'], [null, 'a b c']],
  fresh: [['short', 'open wait open'], ['long', 'open wait open']],
  places: [[null, 'open open clear1 open'], [null, 'open open open']],
  aside: [[null, 'look ask save reply look reply'], [null, 'ask look reply ask']],
  etag: [['ask', 'open wait open'], ['again', 'open wait open']],
  clear: [['delete', 'change open'], ['leave', 'change open open']],
  full: [['lru', 'a b c d'], ['lru', 'a b c a b']],
  swr: [['swr', 'wait open'], ['wait', 'wait open']],
  names: [['new', 'change open'], ['same', 'change open open']],
  write: [['both', 'save crash'], ['later', 'save crash']],
  private: [['private', 'asha ben'], ['shared', 'asha ben']],
  crowd: [['one', 'crowd'], ['none', 'crowd']],
  spread: [['spread', 'minute'], ['same', 'minute']],
  missing: [['remember', 'open open'], ['forget', 'open open open']],
  servers: [['ring', 'add'], ['split', 'add']],
};
const play = (id, [mode, actions], view) => { const s = new Sim(lessons.byId(id), view || 'real', mode); const out = actions.split(' ').map((a) => s.act(a)); return { s, out, last: out[out.length - 1] }; };

test('course: every level has lessons, and every lesson has all its parts', () => {
  lessons.LEVELS.forEach((_, i) => assert.ok(lessons.inLevel(i).length >= 4));
  lessons.list.forEach((l) => {
    ['title', 'term', 'try', 'goal', 'ask', 'why', 'recap', 'code', 'ui', 'backend'].forEach((k) => assert.ok(l[k], l.id + '.' + k));
    assert.equal(l.options.length, 3);
    assert.ok(l.options[l.answer], l.id);
  });
});

test('each goal is reached the right way and not the wrong way', () => {
  lab.forEach((l) => {
    const [good, bad] = PATHS[l.id];
    assert.equal(play(l.id, good).s.done, true, l.id + ' should finish');
    assert.equal(play(l.id, bad).s.done, false, l.id + ' should not finish');
  });
});

test('every story plays with all words filled in and moves between real nodes', () => {
  lab.forEach((l) => ['story', 'real'].forEach((view) => {
    const s = new Sim(l, view);
    l.demo.forEach((d) => {
      if (d.mode) { s.setMode(d.mode); return; }
      s.act(d).beats.forEach((b) => {
        assert.doesNotMatch(b.say + b.snap.meter, /[{}]|undefined|NaN/, l.id + ': ' + b.say);
        if (b.move) b.move.forEach((n) => assert.ok(l.nodes[view][n], l.id + ' node ' + n));
      });
    });
  }));
});

test('details the lessons rely on', () => {
  assert.equal(play('full', ['lru', 'a b c a d']).s.get(1, 'b'), null);
  assert.equal(play('full', ['fifo', 'a b c a d']).s.get(1, 'a'), null);
  assert.equal(play('crowd', ['none', 'crowd']).s.trips, 100);
  assert.equal(play('crowd', ['early', 'crowd']).s.trips, 1);
  assert.match(play('servers', ['split', 'add']).last.beats.pop().snap.meter, /8 of 12/);
  assert.match(play('servers', ['ring', 'add']).last.beats.pop().snap.meter, /4 of 12/);
  assert.equal(play('clear', ['leave', 'change open']).last.beats[1].result.ok, false);
  assert.throws(() => play('what', ['on', 'nope']), RangeError);
});

test('cache evicts by policy', () => {
  const victim = (policy) => {
    const c = new Cache({ capacity: 2, policy });
    c.set('a', 1, 0, 9); c.set('b', 1, 0, 9); c.get('a'); c.get('a'); c.get('b');
    return c.set('c', 1, 0, 9);
  };
  assert.deepEqual([victim('lru'), victim('fifo'), victim('lfu')], ['a', 'a', 'b']);
});

/** 20 simulated seconds of load with a seeded rng. */
function load(id, mode) {
  const x = new JB.pg.caching.Traffic(id, mode, { rng: JB.math.rng(7), rate: 80 });
  for (let i = 0; i < 40; i++) x.step(0.5);
  return Object.assign(x.metrics(20), { total: x.history.reduce((s, b) => s + b.source, 0) });
}

test('live traffic: the chosen strategy changes what the system does', () => {
  assert.ok(load('cache-aside', 'aside').hit > load('cache-aside', 'off').hit + 50);
  assert.equal(load('browser-cache', 'no-store').hit, 0);
  assert.ok(load('revalidation', 'etag').p95 < load('revalidation', 'plain').p95);
  assert.ok(load('swr', 'swr').p95 < load('swr', 'strict').p95);
  assert.ok(load('cache-busting', 'fixed').stale > load('cache-busting', 'hashed').stale);
  assert.ok(load('invalidation', 'ttl').stale > load('invalidation', 'delete').stale);
  assert.ok(load('stampede', 'none').total > load('stampede', 'lock').total * 2);
  assert.ok(load('eviction', 'lfu').hit > load('eviction', 'lru').hit);
});

test('final lesson: only renewing early meets the goal at high load', () => {
  const p95 = (mode) => { const x = new JB.pg.caching.Traffic('stampede', mode, { rng: JB.math.rng(3), rate: 120 }); for (let i = 0; i < 40; i++) x.step(0.5); return x.metrics(10).p95; };
  assert.ok(p95('off') > 500 && p95('none') > 50 && p95('lock') > 50, [p95('off'), p95('none'), p95('lock')].join());
  assert.ok(p95('early') < 50, String(p95('early')));
});

require('../../tests/helpers/likes')(JB, JB.pg.caching, {
  mine: /bread|loaf|bak(e|er|ery)\b|cupboard|cheese|cookie|recipe|\bjam\b|cake|shared shelf|\begg\b/i,
  paths: Object.fromEntries(Object.entries(PATHS).map(([id, [good]]) => [id, good])),
});
