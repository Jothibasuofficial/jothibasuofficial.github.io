/** Unit tests: shared runtime, visits. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JB, memStore } = require('./services.support');

test('visits: record, recent ordering and clear', () => {
  const { store } = memStore('jb.playgrounds');
  const v = new JB.visits.Visits(store);
  v.record('a', 100); v.record('b', 300); v.record('c', 200);
  assert.deepEqual(v.recent(2).map((x) => x.id), ['b', 'c']);
  assert.ok(v.has('a'));
  v.clear();
  assert.deepEqual(v.all(), {});
});

test('address: a folder link gets its file name back on disk, and only then', () => {
  const { page, withFile } = JB.address;
  assert.equal(page('../caching/'), '../caching/');
  assert.equal(withFile('../caching/'), '../caching/index.html');
  assert.equal(withFile('../../?view=classic'), '../../index.html?view=classic');
  assert.equal(withFile('#main'), '#main');
  assert.equal(withFile('../cv.pdf'), '../cv.pdf');
});

test('no page links to index.html', () => {
  const fs = require('node:fs'), path = require('node:path'), SITE = path.join(__dirname, '..', '..', '..');
  const pages = ['index.html', 'experiments/index.html'].concat(globalThis.PLAYGROUND_CATALOG.filter((e) => e.path).map((e) => 'experiments/' + e.path + 'index.html'));
  pages.forEach((f) => assert.doesNotMatch(fs.readFileSync(path.join(SITE, f), 'utf8'), /(href|content)="[^"]*index\.html/, f));
});

test('share: link keeps query and hash, drops index.html, and falls back to canonical on file://', () => {
  const { pageUrl } = JB.share;
  const at = (href) => new URL(href);
  assert.equal(pageUrl(at('https://x.dev/experiments/index.html?topic=AI')), 'https://x.dev/experiments/?topic=AI');
  assert.equal(pageUrl(at('https://x.dev/experiments/caching/#hit/2')), 'https://x.dev/experiments/caching/#hit/2');
  assert.equal(pageUrl(at('https://x.dev/experiments/#main')), 'https://x.dev/experiments/');
  assert.equal(pageUrl(at('file:///Users/me/experiments/index.html'), 'https://x.dev/experiments/'), 'https://x.dev/experiments/');
});

test('share: targets encode the link and title', () => {
  const by = Object.fromEntries(JB.share.targets('https://x.dev/?a=1&b=2', 'Q & A').map((t) => [t.id, new URL(t.href)]));
  assert.equal(by.linkedin.searchParams.get('url'), 'https://x.dev/?a=1&b=2');
  assert.equal(by.x.searchParams.get('text'), 'Q & A');
  assert.equal(by.whatsapp.searchParams.get('text'), 'Q & A https://x.dev/?a=1&b=2');
  assert.equal(by.email.searchParams.get('body'), 'https://x.dev/?a=1&b=2');
});

test('motion: pure helpers', () => {
  assert.equal(JB.motion.CountUp.valueAt(100, 0), 0);
  assert.equal(JB.motion.CountUp.valueAt(100, 1), 100);
  assert.ok(JB.motion.CountUp.valueAt(100, 0.5) > 90); // ease-out-expo front-loads
  assert.equal(JB.motion.ScrollProgress.ratio(0, 1000, 500), 0);
  assert.equal(JB.motion.ScrollProgress.ratio(250, 1000, 500), 0.5);
  assert.equal(JB.motion.ScrollProgress.ratio(10, 400, 500), 0);
});

test('motion: behaviours declare their activation attributes', () => {
  const names = JB.boot.BEHAVIORS;
  names.forEach((n) => assert.ok(JB.motion[n] && JB.motion[n].attr, n + ' is registered with an attr'));
  assert.equal(JB.motion.Magnetic.selector, '[data-magnetic]');
  assert.equal(JB.motion.Ripple.selector, '[data-ripple], .jb-btn');
});

test('chrome: header markup links to site, catalogue and neighbours', () => {
  const cat = JB.catalog.catalog;
  const e = cat.byId('osi-model');
  const html = JB.chrome.headerHTML(e, cat.neighbors('osi-model'), 1);
  assert.match(html, /href="\.\.\/\.\.\/"/);
  assert.match(html, /href="\.\.\/"/);
  assert.match(html, /OSI Model Explorer/);
  assert.match(html, /data-nav="prev"[^>]*|href="\.\.\/mern-lifecycle-map\/"/);
  assert.match(html, /data-theme-toggle/);
});
