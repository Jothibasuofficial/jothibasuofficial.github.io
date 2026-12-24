/** Unit tests: shared runtime, theme. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JB, memStore } = require('./services.support');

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

test('theme sky: outside a page the change simply happens, and every icon has its own mask', () => {
  let changed = 0;
  JB.themeSky.run(() => { changed++; }, { dark: true });
  assert.equal(changed, 1);
  const mask = (svg) => svg.match(/mask id="([^"]+)"/)[1];
  const [a, b] = [JB.themeSky.icon(), JB.themeSky.icon()];
  assert.notEqual(mask(a), mask(b));
  assert.ok(a.includes('url(#' + mask(a) + ')'));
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
