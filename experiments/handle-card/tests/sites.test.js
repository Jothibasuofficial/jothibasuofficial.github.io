/** Unit tests: handle-card, the sites a card can come from. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { O, sites, link, profile, setup, all, layouts, draw, span } = require('./support');
const FIXTURES = require('./fixtures');

const asked = [];
const answer = async (url) => {
  asked.push(url);
  const hit = FIXTURES.find(([part]) => url.includes(part));
  const status = hit ? 200 : url.includes('bsky') ? 400 : 404;
  return { ok: !!hit, status, json: async () => (hit ? hit[1] : { message: 'Profile not found' }), headers: { get: (k) => ((hit && hit[2]) || {})[k] || null } };
};
const PEOPLE = { gitlab: 'ada', codeberg: 'ada', dev: 'ada', stackoverflow: 'jon', huggingface: 'ada', bluesky: 'ada.bsky.social', hackernews: 'Ada' };
const card = async (id, handle) => (await setup().make(answer).load(sites.byId(id), handle || PEOPLE[id])).model;
const facts = (m) => [m.stats.map((s) => profile.count(s) + ' ' + profile.label(s)).join(', '), m.mix.map((x) => x.name).join(), m.top.map((x) => x.name + ' ' + x.score).join(), m.activity.total];

test('sites: each turns its own answers into the same kind of card', async () => {
  assert.deepEqual(facts(await card('gitlab')), ['3 Projects, 43 Stars, 3 Forks', 'Go,Ruby,Shell', 'engine 41,notes 2', 3]);
  assert.deepEqual(facts(await card('codeberg')), ['50 Followers, 120 Repos, 6+ Stars', 'Go,C', 'b 5,a 1', 3]);
  assert.deepEqual(facts(await card('dev')), ['2 Articles, 72 Reactions, 5 Comments', 'node,docker', 'Big 70,Small 2', 1]);
  assert.deepEqual(facts(await card('stackoverflow')), ['1.5M Reputation, 35.8k Answers, 1 Gold badge', 'c#,java', "What's <T> for? 11946", 2]);
  assert.deepEqual(facts(await card('huggingface')), ['9 Followers, 3 Repos, 52 Likes', 'Models,Spaces', 'large 40,demo 9,tiny 3', 2]);
  assert.deepEqual(facts(await card('bluesky')), ['12 Followers, 4 Posts, 16+ Likes', 'Own posts,Replies,Reposts', 'A post without words 9,Hello world 7,yes 0', 4]);
  assert.deepEqual(facts(await card('hackernews')), ['157 Karma, 2 Stories, 94 Points', 'a.example', 'High 90,Low 4', 1]);
});

test('sites: text is plain, and only web addresses become links', async () => {
  const so = await card('stackoverflow');
  assert.equal(so.login, 'Jon & Co');
  assert.equal(so.bio, 'Author of C# in Depth, and more');
  assert.equal((await card('hackernews')).bio, 'Bug fixer. More');
  assert.equal((await card('huggingface')).bio, '<3 engines');
  assert.equal((await card('codeberg')).website, 'https://ada.example');
  assert.equal((await card('dev')).website, '');
  assert.equal((await card('bluesky')).avatar, 'https://pds.example/xrpc/com.atproto.sync.getBlob?did=did:plc:abc&cid=bafk');
});

test('sites: unknown and private accounts are told apart', async () => {
  for (const id of ['gitlab', 'codeberg', 'dev', 'huggingface', 'hackernews']) await assert.rejects(card(id, 'nobody'), { kind: 'not-found' }, id);
  await assert.rejects(card('bluesky', 'nobody.bsky.social'), { kind: 'not-found' });
  await assert.rejects(card('bluesky', 'hidden.bsky.social'), { kind: 'private' });
});

test('sites: a Stack Overflow name is kept by number, and both find the saved card', async () => {
  const it = setup().make(answer), site = sites.byId('stackoverflow');
  assert.equal((await it.load(site, 'jon')).model.handle, '22');
  const before = asked.length;
  for (const name of ['jon', '22']) assert.equal((await it.load(site, name)).from, 'cache');
  assert.equal(asked.length, before);
  assert.deepEqual(site.problem(400, () => null, { error_id: 502, error_message: 'more requests available in 77 seconds' }), { kind: 'rate-limit', wait: 77 });
});

test('sites: a limit on one site leaves the others alone', async () => {
  const s = setup(), busy = s.make(async (url) => (url.includes('dev.to') ? s.reply(429, null) : answer(url)));
  await assert.rejects(busy.load(sites.byId('dev'), 'ada'), { kind: 'rate-limit' });
  assert.equal((await busy.load(sites.byId('gitlab'), 'ada')).from, 'network');
});

test('sites: a pasted address picks its site, and links remember it', () => {
  const pasted = { 'https://gitlab.com/ada': 'ada gitlab', 'codeberg.org/ada/x': 'ada codeberg', 'https://dev.to/ada/an-article-1': 'ada dev', 'https://stackoverflow.com/users/22656/jon-skeet': '22656 stackoverflow',
    'https://huggingface.co/ada': 'ada huggingface', 'https://bsky.app/profile/ada.bsky.social': 'ada.bsky.social bluesky', 'https://news.ycombinator.com/user?id=pg': 'pg hackernews', 'https://github.com/ada?tab=x': 'ada github' };
  for (const [text, want] of Object.entries(pasted)) { const r = link.readHandle(text, 'github'); assert.equal(r.handle + ' ' + r.site, want); }
  assert.equal(link.readHandle('@ada', 'bluesky').handle, 'ada.bsky.social');
  for (const s of sites.all) {
    assert.ok(link.readHandle('https://example.com/ada', s.id).error, s.id);
    const state = { ...O.defaults, handle: 'jon skeet', site: s.id, edit: false };
    assert.equal(link.query(state).includes('site='), s.id !== 'github');
    assert.equal(link.readHandle(s.address('ada'), 'github').site, s.id);
  }
  assert.equal(link.parse('?u=jon%20skeet&site=stackoverflow').handle, 'jon skeet');
  assert.equal(link.parse('?u=ada&site=nope').site, 'github');
});

test('scene: cards of every site keep their words inside and apart', async () => {
  for (const id of Object.keys(PEOPLE)) {
    const m = await card(id);
    for (const l of layouts) {
      const texts = draw(m, l, all).nodes.filter((n) => n.type === 'text');
      assert.ok(texts.some((n) => n.text.includes('On ' + sites.byId(id).name) || n.text.includes('on ' + sites.byId(id).name)) || l.id === 'strip', id);
      for (const n of texts) {
        const [a, b] = span(n);
        assert.ok(a >= 30 && b <= l.w - 30, id + '/' + l.id + ' ' + n.text);
        for (const o of texts) if (n !== o && !n.role && !o.role && Math.abs(n.y - o.y) < 4) { const [c, d] = span(o); assert.ok(b <= c + 1 || d <= a + 1, id + '/' + l.id + ' ' + n.text + ' | ' + o.text); }
      }
    }
  }
});
