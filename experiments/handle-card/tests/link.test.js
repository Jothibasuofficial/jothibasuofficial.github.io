/** Unit tests: handle-card, link. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { O, link, profile, shape, NOW, USER, REPOS, model } = require('./support');

/* ---------------------------------------------------------------- link */
test('link: every choice survives a round trip and defaults stay out of the address', () => {
  const s = { edit: false, handle: 'mira', site: 'dev', theme: 'aurora', pattern: 'knot', layout: 'strip', year: null, hide: ['bio', 'repos'] };
  assert.equal(link.query(s), '?u=mira&site=dev&theme=aurora&pattern=knot&layout=strip&hide=bio,repos');
  assert.deepEqual(link.parse(link.query(s)), s);
  assert.equal(link.query({ handle: 'mira', ...O.defaults }), '?u=mira');
});

test('link: a year goes with sites that have them, and every section can be shown', () => {
  const s = { edit: false, handle: 'mira', ...O.defaults, year: 2024, hide: [] };
  assert.equal(link.query(s), '?u=mira&year=2024&hide=none');
  assert.deepEqual(link.parse(link.query(s)), s);
  assert.equal(link.query({ ...s, site: 'dev' }), '?u=mira&site=dev&hide=none');
  ['1999', '2999', 'x', ''].forEach((y) => assert.equal(link.parse('?u=mira&year=' + y).year, null, y));
});

test('link: an empty or damaged address still gives a card', () => {
  const plain = { edit: true, handle: O.sample, site: 'github', theme: 'titanium', pattern: 'orbit', layout: 'auto', year: null, hide: ['stats', 'activity'] };
  assert.deepEqual(link.parse(''), plain);
  assert.deepEqual(link.parse('?u=%3Cscript%3E&theme=nope&pattern=plaid&layout=huge&hide=x,,y'), plain);
});

test('link: reads names, @names and pasted profile addresses', () => {
  ['mira', ' @mira ', 'github.com/mira', 'https://github.com/mira/tiny?tab=readme', 'https://www.github.com/mira/'].forEach((v) => assert.equal(link.readHandle(v).handle, 'mira', v));
  assert.match(link.readHandle('  ').error, /Enter/);
  ['two words', '-dash', 'a'.repeat(40), 'ünal'].forEach((v) => assert.ok(link.readHandle(v, 'github').error, v));
});

test('link: a shared link is the full view, and only the address of the editor says edit', () => {
  const s = { handle: 'mira', ...O.defaults, edit: true };
  assert.equal(link.query(s), '?u=mira');
  assert.equal(link.address(s), '?u=mira&edit');
  assert.equal(link.parse(link.query(s)).edit, false);
  assert.equal(link.parse(link.address(s)).edit, true);
  assert.equal(link.address({ ...s, edit: false }), link.query(s));
});

/* ---------------------------------------------------------------- profile */
test('profile: forks do not count, repositories rank by stars, text is tidied', () => {
  const m = model();
  assert.deepEqual(m.stats.map((s) => s.n), [24013, 4, 1208]);
  assert.deepEqual(m.top.map((r) => r.name), ['big', 'tiny', 'other']);
  assert.deepEqual(m.mix.map((l) => l.name), ['Rust', 'Zig']);
  assert.equal(m.bio, 'Compilers. And <b>parsers</b>');
  assert.equal(m.stats[2].partial, false);
  assert.equal(shape({ ...USER, name: null, public_repos: 300 }, REPOS, null, NOW).name, 'Mira');
  assert.equal(profile.count(shape({ ...USER, public_repos: 300 }, REPOS, null, NOW).stats[2]), '1.2k+');
});

test('profile: languages keep the top three and add up to one', () => {
  const l = profile.tally('Rust Rust Rust Zig Zig C Go Java'.split(' '));
  assert.deepEqual(l.map((x) => x.name), ['Rust', 'Zig', 'C', 'Other']);
  assert.ok(Math.abs(l.reduce((s, x) => s + x.share, 0) - 1) < 1e-9);
});

test('profile: activity covers 30 days, or what 100 events span for busy accounts', () => {
  const a = model().activity;
  assert.equal(a.steps.length, 30);
  assert.equal(a.steps[29], 2);
  assert.equal(a.steps[0], 1);
  assert.equal(a.total, 4);
  const busy = profile.activity(Array.from({ length: 100 }, (_, i) => NOW - i * 0.05 * 864e5), NOW, { unit: 'event', full: true });
  assert.ok(busy.capped && busy.days === 5 && busy.steps.every((n) => n > 0));
  assert.equal(profile.activityText(busy), 'Last 100 public events, over 5 days');
  assert.equal(profile.activityText(profile.activity([], NOW, { unit: 'event' })), 'No public activity in the last 30 days');
  assert.equal(profile.activityText(null), 'Recent activity is not available');
});
