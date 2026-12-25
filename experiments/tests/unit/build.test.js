/** Unit tests: the build tool (bundle order, generated catalogue HTML). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const EXP = path.join(__dirname, '..', '..');

const load = () => import(path.join(EXP, 'tools', 'lib', 'markup.mjs'));

const slash = (p) => p.split(path.sep).join('/');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)]));
const partsOf = (dir) => Object.values(JSON.parse(fs.readFileSync(path.join(dir, 'bundle.json'), 'utf8'))).flat();

test('every bundle.json lists each script, stylesheet and page part of its folder exactly once', () => {
  const folders = fs.readdirSync(EXP).map((d) => path.join(EXP, d)).filter((d) => fs.existsSync(path.join(d, 'bundle.json')));
  assert.ok(folders.length > 10);
  for (const dir of folders) {
    const listed = partsOf(dir).filter((p) => !p.startsWith('..')).sort();
    const found = ['js', 'css', 'html'].map((d) => path.join(dir, d)).filter(fs.existsSync).flatMap(walk).map((p) => slash(path.relative(dir, p)));
    assert.deepEqual(listed, found.sort(), path.basename(dir));
  }
});

test('the shared runtime starts with the namespace and ends with boot', () => {
  const js = JSON.parse(fs.readFileSync(path.join(EXP, 'shared', 'bundle.json'), 'utf8'))['dist/jb.js'];
  assert.equal(js[0], 'js/core/namespace.js');
  assert.equal(js[js.length - 1], 'js/boot.js');
});

test('cardHTML escapes content and renders live vs lab cards differently', async () => {
  const { cardHTML } = await load();
  const live = cardHTML({ id: 'x', name: 'A <b>', path: 'x/', category: 'C & D', status: 'live', icon: 'fa-bolt', color: '#123456', cta: 'Go', summary: '"quoted"', tags: ['t1'] });
  assert.match(live, /<a class="pg-card" href="x\/"/);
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

test('squeeze() drops notes and spacing, and leaves scripts, <pre> and one space between words alone', async () => {
  const { squeeze } = await import(path.join(EXP, '..', 'tools', 'lib', 'page.mjs'));
  const page = '<body>\n  <!-- note -->\n  <p>one\n     <b>two</b>\u00a0 <i>three</i></p>\n\n  <pre>a\n   b</pre>\n  <!-- gen:x --><!-- /gen:x -->\n  <script>\n  // keep\n  </script>\n</body>\n';
  const out = squeeze(page);
  assert.equal(out, '<body> <p>one <b>two</b>\u00a0 <i>three</i></p> <pre>a\n   b</pre>\n<!-- gen:x -->\n<!-- /gen:x -->\n<script>\n  // keep\n  </script>\n</body>\n');
  assert.equal(squeeze(out), out);
});

test('index.html JSON-LD lists exactly the live playgrounds', () => {
  const html = fs.readFileSync(path.join(EXP, 'index.html'), 'utf8');
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  const live = require('../helpers/jb') && globalThis.PLAYGROUND_CATALOG;
  assert.equal(ld.mainEntity.numberOfItems, live.filter((e) => e.status === 'live').length);
});

test('the numbers of the home page count every product and only the live labs, and link to each', async () => {
  const { numberRegions } = await import(path.join(EXP, '..', 'tools', 'lib', 'numbers.mjs'));
  const r = numberRegions("var PROJECT_CATALOG = [{ id: 'a', name: 'A & B', domain: 'Finance' }];",
    "var PLAYGROUND_CATALOG = [{ name: 'One', path: 'one/', icon: 'fa-bolt', status: 'live' }, { name: 'Later', icon: 'fa-bolt', status: 'soon' }];");
  assert.equal(r['product-count'], 1);
  assert.equal(r['lab-count'], 1);
  assert.match(r.products, /openCaseStudy\('a'\)[\s\S]*A &amp; B/);
  assert.match(r.labs, /href="experiments\/one\/"/);
  assert.doesNotMatch(r.labs, /Later/);
});
