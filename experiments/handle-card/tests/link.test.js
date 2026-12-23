/** Unit tests: handle-card, link. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { O, link, profile, NOW, USER, REPOS, model, ago } = require('./support');

/* ---------------------------------------------------------------- link */
test('link: every choice survives a round trip and defaults stay out of the address', () => {
  const s = { handle: 'mira', theme: 'aurora', layout: 'strip', hide: ['bio', 'repos'] };
  assert.equal(link.query(s), '?u=mira&theme=aurora&layout=strip&hide=bio,repos');
  assert.deepEqual(link.parse(link.query(s)), s);
  assert.equal(link.query({ handle: 'mira', ...O.defaults }), '?u=mira');
});

test('link: an empty or damaged address still gives a card', () => {
  const plain = { handle: O.sample, theme: 'obsidian', layout: 'auto', hide: [] };
  assert.deepEqual(link.parse(''), plain);
  assert.deepEqual(link.parse('?u=%3Cscript%3E&theme=nope&layout=huge&hide=x,,y'), plain);
});

test('link: reads names, @names and pasted profile addresses', () => {
  ['mira', ' @mira ', 'github.com/mira', 'https://github.com/mira/tiny?tab=readme', 'https://www.github.com/mira/'].forEach((v) => assert.equal(link.readHandle(v).handle, 'mira', v));
  assert.match(link.readHandle('  ').error, /Enter/);
  ['two words', '-dash', 'a'.repeat(40), 'ünal'].forEach((v) => assert.ok(link.readHandle(v).error, v));
});

/* ---------------------------------------------------------------- profile */
test('profile: forks do not count, repositories rank by stars, text is tidied', () => {
  const m = model();
  assert.equal(m.stars, 1208);
  assert.deepEqual(m.top.map((r) => r.name), ['big', 'tiny', 'other']);
  assert.deepEqual(m.languages.map((l) => l.name), ['Rust', 'Zig']);
  assert.equal(m.bio, 'Compilers. And <b>parsers</b>');
  assert.equal(m.starsPartial, false);
  assert.equal(profile.shape({ ...USER, name: null, public_repos: 300 }, REPOS, null, NOW).name, 'Mira');
  assert.equal(profile.starsText(profile.shape({ ...USER, public_repos: 300 }, REPOS, null, NOW)), '1.2k+');
});

test('profile: languages keep the top three and add up to one', () => {
  const l = profile.languages('Rust Rust Rust Zig Zig C Go Java'.split(' ').map((x) => ({ language: x })));
  assert.deepEqual(l.map((x) => x.name), ['Rust', 'Zig', 'C', 'Other']);
  assert.ok(Math.abs(l.reduce((s, x) => s + x.share, 0) - 1) < 1e-9);
});

test('profile: activity covers 30 days, or what 100 events span for busy accounts', () => {
  const a = model().activity;
  assert.equal(a.steps.length, 30);
  assert.equal(a.steps[29], 2);
  assert.equal(a.steps[0], 1);
  assert.equal(a.total, 4);
  const busy = profile.activity(Array.from({ length: 100 }, (_, i) => ({ created_at: ago(i * 0.05) })), NOW);
  assert.ok(busy.capped && busy.days === 5 && busy.steps.every((n) => n > 0));
  assert.equal(profile.activityText(busy), 'Last 100 public events, over 5 days');
  assert.equal(profile.activityText(profile.activity([], NOW)), 'No public activity in the last 30 days');
  assert.equal(profile.activityText(null), 'Recent activity is not available');
});
