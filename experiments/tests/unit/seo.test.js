/** Unit tests: what search engines, link previews and AI crawlers get (tools/lib/seo/). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const SITE = path.join(__dirname, '..', '..', '..');
const HOME = 'https://jothibasuofficial.github.io/';

const lib = (name) => import(path.join(SITE, 'tools', 'lib', 'seo', name));
const file = (p) => fs.readFileSync(path.join(SITE, p), 'utf8');
async function pages() { const facts = (await lib('facts.mjs')).siteFacts(SITE); return { facts, list: (await lib('head.mjs')).pagesOf(facts) }; }
const htmlOf = (page) => file(path.join(page.url.replace(HOME, ''), 'index.html'));
const graphOf = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];

test('every page has one address, one preview that exists, and structured data', async () => {
  const { facts, list } = await pages();
  assert.equal(list.length, facts.live.length + 2);
  for (const page of list) {
    const html = htmlOf(page), all = (re) => [...html.matchAll(re)].map((m) => m[1]);
    assert.deepEqual(all(/<link rel="canonical" href="([^"]*)"/g), [page.url], page.id);
    assert.deepEqual(all(/<meta property="og:url" content="([^"]*)"/g), [page.url], page.id);
    assert.deepEqual(all(/<meta property="og:image" content="([^"]*)"/g), [page.image], page.id);
    assert.equal(all(/<meta name="description" content="([^"]*)"/g).length, 1, page.id);
    const png = fs.readFileSync(path.join(SITE, page.picture));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], page.id);
    assert.ok(graphOf(html).some((n) => n['@type'] === 'Person' && n.name === facts.person.name), page.id);
  }
});

test('the Labs list exactly the live playgrounds, the home page every product', async () => {
  const { facts, list } = await pages(), names = (l) => l.itemListElement.map((x) => x.item.name);
  const labs = graphOf(htmlOf(list.find((p) => p.id === 'labs'))).find((n) => n['@type'] === 'CollectionPage');
  assert.deepEqual(names(labs.mainEntity), facts.live.map((e) => e.name));
  const home = htmlOf(list[0]);
  assert.deepEqual(names(graphOf(home).find((n) => /ecosystems/.test(n.name))), facts.products.map((p) => p.name));
  for (const p of facts.products) assert.ok(home.includes(`openCaseStudy('${p.id}')`), p.id); // on the page without a script
});

test('the sitemap and the files for AI assistants name every page and product', async () => {
  const { facts, list } = await pages(), map = file('sitemap.xml'), short = file('llms.txt'), full = file('llms-full.txt');
  for (const page of list) assert.ok(map.includes(`<loc>${page.url}</loc>`), page.id);
  for (const e of facts.live) assert.ok(short.includes(`${HOME}experiments/${e.path}`) && full.includes(`### ${e.name}`), e.id);
  for (const p of facts.products) assert.ok(short.includes(`[${p.name}]`) && full.includes(`### ${p.name}`), p.id);
  assert.match(file('robots.txt'), /Sitemap: https:\/\/jothibasuofficial\.github\.io\/sitemap\.xml/);
  assert.ok(!full.includes(facts.person.email) && !short.includes(facts.person.email)); // no address for spam robots to collect
});
