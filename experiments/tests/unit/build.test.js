/** Unit tests: the build tool (bundle order, generated catalogue HTML). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const EXP = path.join(__dirname, '..', '..');

const load = () => import(path.join(EXP, 'tools', 'build.mjs'));

test('bundle manifest lists every shared source file exactly once', async () => {
  const { JS_ORDER, CSS_ORDER } = await load();
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)]));
  const rel = (p) => path.relative(EXP, p).split(path.sep).join('/');
  assert.deepEqual([...JS_ORDER].sort(), walk(path.join(EXP, 'shared/js')).map(rel).sort());
  assert.deepEqual([...CSS_ORDER].sort(), walk(path.join(EXP, 'shared/css')).map(rel).sort());
  assert.equal(JS_ORDER[0], 'shared/js/core/namespace.js');
  assert.equal(JS_ORDER[JS_ORDER.length - 1], 'shared/js/boot.js');
});

test('cardHTML escapes content and renders live vs lab cards differently', async () => {
  const { cardHTML } = await load();
  const live = cardHTML({ id: 'x', name: 'A <b>', path: 'x/index.html', category: 'C & D', status: 'live', icon: 'fa-bolt', color: '#123456', cta: 'Go', summary: '"quoted"', tags: ['t1'] });
  assert.match(live, /<a class="pg-card" href="x\/index.html"/);
  assert.match(live, /A &lt;b&gt;/);
  assert.match(live, /data-cat="C &amp; D"/);
  assert.match(live, /&quot;quoted&quot;/);
  const lab = cardHTML({ id: 'y', name: 'Y', category: 'C', status: 'soon', icon: 'fa-bolt', color: '#123456', summary: 's', tags: ['t'] });
  assert.doesNotMatch(lab, /<a /);
  assert.match(lab, /Coming soon/);
});

test('inject() replaces only the marked region and fails on a missing marker', async () => {
  const { inject } = await load();
  const html = 'a<!-- gen:x -->old<!-- /gen:x -->b';
  assert.equal(inject(html, 'x', 'NEW'), 'a<!-- gen:x -->\nNEW\n<!-- /gen:x -->b');
  assert.throws(() => inject(html, 'y', ''), /missing/);
});

test('index.html JSON-LD lists exactly the live playgrounds', () => {
  const html = fs.readFileSync(path.join(EXP, 'index.html'), 'utf8');
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  const live = globalThis.PLAYGROUND_CATALOG || require(path.join(EXP, '..', 'assets', 'js', 'playgrounds.js'));
  assert.equal(ld.mainEntity.numberOfItems, live.filter((e) => e.status === 'live').length);
});
