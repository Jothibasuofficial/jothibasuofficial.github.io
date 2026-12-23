/** Unit tests: handle-card, profile. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { NOW, profile, model, setup, USER } = require('./support');

const LIMIT = { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(NOW / 1000 + 600) };

test('profile: compact numbers', () => {
  assert.deepEqual([0, 950, 999, 1000, 1234, 24013, 240123, 999999, 1.25e6].map(profile.compact), ['0', '950', '999', '1k', '1.2k', '24k', '240k', '1M', '1.2M']);
});

test('profile: the summary follows the visible sections', () => {
  assert.match(profile.summary(model()), /^Mira S \(@Mira\) on GitHub since 2011\n[^]*24k followers, 4 public repositories, 1.2k stars\nLanguages: Rust 67%, Zig 33%/);
  assert.equal(profile.summary(model(), []), 'Mira S (@Mira) on GitHub since 2011');
});

test('github: three requests, then an hour from the cache whatever the letter case', async () => {
  const { client, calls, clock } = setup();
  assert.equal((await client.load('mira')).from, 'network');
  assert.equal(calls.length, 3);
  clock.t += 59 * 60e3;
  assert.equal((await client.load('MIRA')).from, 'cache');
  assert.equal(calls.length, 3);
  clock.t += 2 * 60e3;
  assert.equal((await client.load('mira')).from, 'network');
  assert.equal((await client.load('mira', { fresh: true })).from, 'network');
  assert.equal(calls.length, 9);
});

test('github: an unknown name costs one request', async () => {
  const s = setup(); s.world.user = () => s.reply(404, {});
  await assert.rejects(s.client.load('ghost'), { kind: 'not-found' });
  assert.equal(s.calls.length, 1);
});

test('github: rate limit is reported with its reset time and stops further requests until then', async () => {
  const s = setup(); s.world.user = () => s.reply(403, {}, LIMIT);
  await assert.rejects(s.client.load('mira'), { kind: 'rate-limit', resetAt: NOW + 600e3 });
  await assert.rejects(s.client.load('someone'), { kind: 'rate-limit' });
  assert.equal(s.calls.length, 1);
  await assert.rejects(s.client.load('mira', { fresh: true }), { kind: 'rate-limit' }); // "Try again" really asks
  assert.equal(s.calls.length, 2);
  s.clock.t += 601e3; s.world.user = () => s.reply(200, USER);
  assert.equal((await s.client.load('mira')).from, 'network');
});

test('github: secondary limits use retry-after; a plain 403 is a server problem', async () => {
  const s = setup(); s.world.user = () => s.reply(429, {}, { 'retry-after': '90' });
  await assert.rejects(s.client.load('mira'), { kind: 'rate-limit', resetAt: NOW + 90e3 });
  const p = setup(); p.world.user = () => p.reply(403, {});
  await assert.rejects(p.client.load('mira'), { kind: 'server' });
});

test('github: an older saved card is shown when GitHub cannot answer, for up to a week', async () => {
  const s = setup(); await s.client.load('mira');
  s.world.user = () => { throw new TypeError('Failed to fetch'); };
  s.clock.t += 2 * 3600e3;
  const r = await s.client.load('mira');
  assert.equal(r.from, 'saved'); assert.equal(r.problem.kind, 'offline'); assert.equal(r.at, NOW);
  s.clock.t += 8 * 864e5;
  await assert.rejects(s.client.load('mira'), { kind: 'offline' });
});
