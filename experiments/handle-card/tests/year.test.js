/** Unit tests: handle-card, the calendar and the activity overview. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JB, O, NOW, ago, setup, model, github, profile, layouts, all, draw, PEOPLE, PAGE } = require('./support');
const { calendar, overview, calendarText, percent } = JB.pg.handleCard.year;
const at = (d) => Date.parse(ago(d));

test('year: the last twelve months are whole weeks from a Sunday to today, older days left out', () => {
  const c = model().calendar, days = c.levels.length;
  assert.ok(days >= 365 && days <= 371);
  assert.equal(new Date(NOW - (days - 1) * 864e5).getUTCDay(), 0);
  assert.equal(c.levels.slice(-2), '24');
  assert.equal(c.levels.replace(/0/g, ''), '124');
  assert.equal(calendarText(c), '1,234 contributions in the last year');
});

test('year: a calendar year has all of its own days and no others', () => {
  for (const year of [2019, 2022, 2024, 2028]) {
    const c = calendar([{ at: Date.UTC(year - 1, 11, 31), n: 9 }, { at: Date.UTC(year, 0, 1), n: 9 }, { at: Date.UTC(year, 11, 31), n: 9 }, { at: Date.UTC(year + 1, 0, 1), n: 9 }], NOW, { year });
    assert.equal(c.levels.indexOf('4'), new Date(Date.UTC(year, 0, 1)).getUTCDay(), 'starts on its weekday');
    assert.equal(c.levels.replace(/-/g, '').length, year % 4 ? 365 : 366);
    assert.ok(/^-*4.*4$/.test(c.levels) && c.total === 18);
    assert.equal(calendarText(c), '18 contributions in ' + year);
  }
});

test('year: a site without levels gets them from its busiest day', () => {
  const c = calendar([{ at: at(3), n: 1 }, { at: at(2), n: 4 }, { at: at(2), n: 4 }, { at: at(0), n: 5 }], NOW);
  assert.equal(c.levels.slice(-4), '1403');
  assert.equal(calendarText({ ...c, total: 1 }), '1 contribution in the last year');
  assert.equal(c.total, 14);
});

test('overview: the shares are the ones GitHub shows on the profile', async () => {
  const s = setup(), { overview: o } = await s.year('jothibasu-smartaudit', null);
  assert.deepEqual(o.map((k) => k.name + ' ' + percent(k)), ['Code review 38%', 'Issues 0%', 'Pull requests 0%', 'Commits 62%']);
  assert.equal(overview({ Commits: 0 }), null);
  assert.match(profile.summary(model(), github), /\n1,234 contributions in the last year\nActivity overview: Commits 62%, Code review 38%, Issues 0%, Pull requests 0%\n/);
  assert.doesNotMatch(profile.summary({ ...model(), waiting: ['calendar', 'overview'] }, github), /contributions in|overview/); // nothing is said before it is known
});

test('github: a year is asked for by its dates, and a past one is kept', async () => {
  const s = setup(), got = await s.year('Mira', 2024);
  assert.equal(got.calendar.total, 2465);
  assert.equal(got.calendar.year, 2024);
  assert.deepEqual(s.calls.map((u) => u.replace(/^https:\/\//, '')), ['github-contributions-api.jogruber.de/v4/Mira?y=2024', 'r.jina.ai/https://github.com/users/Mira/contributions?from=2024-01-01&to=2024-12-31']);
  s.clock.t += 3 * 864e5;
  assert.deepEqual(await s.year('mira', 2024), got);
  assert.equal(s.calls.length, 2);
  await s.year('mira', null);
  s.clock.t += 2 * 3600e3;
  await s.year('mira', null);
  assert.equal(s.calls.length, 6);
});

test('github: an overview its owner turned off is not there; one that did not come is asked for again soon', async () => {
  const s = setup(); s.world.page = () => s.reply(422, '{}');
  assert.equal((await s.year('mira', null)).overview, null);
  await s.year('mira', null);
  assert.equal(s.calls.length, 2); // known, so not asked again
  const t = setup(); t.world.page = () => t.reply(429, ''); t.world.days = () => t.reply(200, 'not json');
  assert.deepEqual(await t.year('mira', null), { calendar: undefined, overview: undefined });
  t.world.page = () => t.reply(200, PAGE); t.world.days = () => { throw new TypeError('offline'); };
  t.clock.t += 6 * 60e3;
  const got = await t.year('mira', null);
  assert.ok(got.overview && !got.calendar);
  assert.equal((await t.load('mira')).from, 'network'); // the site itself is never blocked by these
});

test('client: a card kept by an older version is asked for again', async () => {
  const s = setup();
  await s.load('mira');
  s.store.update('profiles', (cards) => { delete cards['github:mira'].model.v; return cards; }, {});
  assert.equal((await s.load('mira')).from, 'network');
});

test('scene: a card grows only when both rows are on it, and keeps its size while a part is on its way', () => {
  const [wide, portrait, strip] = layouts, h = (l, off, who) => draw(PEOPLE[who || 'usual'], l, all.filter((id) => !(off || []).includes(id))).h;
  assert.equal(h(wide), 800);
  assert.equal(h(wide, ['languages', 'repos']), 630);
  assert.equal(h(wide, ['calendar', 'overview']), 630);
  assert.equal(h(wide, [], 'empty'), 630); // nothing came, so nothing is left blank
  assert.equal(h(portrait, ['calendar', 'overview']), 1350);
  assert.ok(h(portrait) > h(portrait, ['overview']));
  assert.equal(h(strip), 300);
  const waiting = draw({ ...model(), waiting: ['calendar', 'overview'] }, wide);
  assert.equal(waiting.h, 800);
  assert.ok(!waiting.nodes.some((n) => /contributions|Commits|%/.test(n.type === 'text' && n.text) && !/^(67|33)%$/.test(n.text)));
});
