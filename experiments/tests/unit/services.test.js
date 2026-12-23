/** Unit tests: shared services (theme, shortcuts, visits) and motion helpers. */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../helpers/jb');

function memStore(ns) {
  const mem = new Map();
  return { mem, store: new JB.core.Store(ns, { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }) };
}
function fakeRoot() {
  const cls = new Set();
  return { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) }, ownerDocument: null, cls };
}

test('theme: defaults to light, toggles, persists under the shared key and notifies', () => {
  const { mem, store } = memStore('');
  const root = fakeRoot();
  const t = new JB.theme.ThemeService(store, root);
  const seen = [];
  t.onChange((m) => seen.push(m));
  assert.equal(t.get(), 'light');
  assert.equal(t.toggle(), 'dark');
  assert.equal(mem.get('jb-portfolio-theme'), 'dark');
  assert.ok(root.cls.has('dark') && !root.cls.has('light'));
  t.set('light');
  assert.ok(root.cls.has('light') && !root.cls.has('dark'));
  assert.deepEqual(seen, ['dark', 'light']);
  assert.throws(() => t.set('sepia'), RangeError);
});

test('theme: an unknown stored value falls back to light', () => {
  const { store } = memStore('');
  store.set('jb-portfolio-theme', 'purple');
  assert.equal(new JB.theme.ThemeService(store, fakeRoot()).get(), 'light');
});

test('shortcuts: combo normalisation and matching', () => {
  const S = JB.shortcuts;
  assert.equal(S.normalise('Cmd+K'), 'mod+k');
  assert.equal(S.normalise('ctrl+shift+p'), 'mod+shift+p');
  assert.equal(S.comboOf({ key: 'k', metaKey: true }), 'mod+k');
  assert.equal(S.comboOf({ key: '?', shiftKey: true }), '?');
  assert.equal(S.comboOf({ key: 'ArrowLeft', shiftKey: true }), 'shift+arrowleft');
  assert.equal(S.comboOf({ key: ' ' }), 'space');
  assert.ok(S.pretty('mod+shift+k').includes('K'));
});

test('shortcuts: handle() respects typing, when() and last-registered-wins', () => {
  const s = new JB.shortcuts.Shortcuts();
  s._bound = true; // no document in Node
  const calls = [];
  s.register({ key: 'space', label: 'a', run: () => calls.push('a') });
  s.register({ key: 'space', label: 'b', run: () => calls.push('b'), when: () => calls.length > 0 });
  s.register({ key: 'mod+k', label: 'k', run: () => calls.push('k'), allowInInputs: true });
  const ev = (key, extra) => Object.assign({ key, target: { tagName: 'DIV' }, preventDefault() {} }, extra);
  s.handle(ev(' '));                      // b's when() is false -> a
  s.handle(ev(' '));                      // now b wins
  s.handle(ev(' ', { target: { tagName: 'INPUT' } }));      // ignored while typing
  s.handle(ev('k', { metaKey: true, target: { tagName: 'INPUT' } })); // allowed in inputs
  assert.deepEqual(calls, ['a', 'b', 'k']);
});

test('visits: record, recent ordering and clear', () => {
  const { store } = memStore('jb.playgrounds');
  const v = new JB.visits.Visits(store);
  v.record('a', 100); v.record('b', 300); v.record('c', 200);
  assert.deepEqual(v.recent(2).map((x) => x.id), ['b', 'c']);
  assert.ok(v.has('a'));
  v.clear();
  assert.deepEqual(v.all(), {});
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
  assert.match(html, /href="\.\.\/\.\.\/index\.html"/);
  assert.match(html, /href="\.\.\/index\.html"/);
  assert.match(html, /OSI Model Explorer/);
  assert.match(html, /data-nav="prev"[^>]*|href="\.\.\/mern-lifecycle-map\/index\.html"/);
  assert.match(html, /data-theme-toggle/);
});
