/** Unit tests: catalogue page pure logic (view state, URL sync, fuzzy search). */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../helpers/jb');
require('../../home/js/core/catalog-view.js');
require('../../home/js/core/fuzzy.js');
const { CatalogView, fuzzy } = JB.home;
const list = globalThis.PLAYGROUND_CATALOG;

test('CatalogView: featured order is the curated catalogue order', () => {
  assert.deepEqual(new CatalogView(list).compute().map((e) => e.id), list.map((e) => e.id));
});

test('CatalogView: sort az and status', () => {
  const v = new CatalogView(list, { sort: 'az' });
  const names = v.compute().map((e) => e.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  v.set({ sort: 'status' });
  const st = v.compute().map((e) => e.status);
  assert.equal(st.lastIndexOf('live'), st.filter((s) => s === 'live').length - 1);
});

test('CatalogView: set() reports changes and rejects unknown sorts', () => {
  const v = new CatalogView(list);
  assert.equal(v.set({ category: 'All' }), false);
  assert.equal(v.set({ category: 'AI & ML' }), true);
  v.set({ sort: 'random' });
  assert.equal(v.state.sort, 'featured');
});

test('CatalogView: summary wording', () => {
  const v = new CatalogView(list, { category: 'AI & ML', query: ' token ' });
  assert.equal(v.summary(1), '1 playground in AI & ML matching “token”');
  assert.equal(new CatalogView(list).summary(15), '15 playgrounds');
});

test('CatalogView: URL round-trip and sanitisation', () => {
  const v = new CatalogView(list, { category: 'Databases', query: 'index', sort: 'az' });
  const q = v.toQuery();
  assert.equal(q, '?topic=Databases&q=index&sort=az');
  assert.deepEqual(CatalogView.fromQuery(q, ['All', 'Databases']), { category: 'Databases', query: 'index', sort: 'az' });
  assert.deepEqual(CatalogView.fromQuery('?topic=Nope&sort=evil', ['All', 'Databases']), { category: 'All', query: '', sort: 'featured' });
  assert.equal(new CatalogView(list).toQuery(), '');
});

test('fuzzy: subsequence match with useful ranking', () => {
  assert.equal(fuzzy.match('xyz', 'OSI Model Explorer'), null);
  const r = fuzzy.match('osi', 'OSI Model Explorer');
  assert.deepEqual(r.hits, [0, 1, 2]);
  const items = list.filter((e) => e.status === 'live');
  const top = (q) => fuzzy.rank(items, q, (e) => [e.name, e.category, e.tags.join(' ')])[0].item.id;
  assert.equal(top('osi'), 'osi-model');
  assert.equal(top('stack heap'), 'stack-vs-heap');
  assert.equal(top('kinetic'), 'kinetic-xox');
  assert.equal(top('mongo'), 'mongo-architect');
  assert.equal(fuzzy.rank(items, '', (e) => [e.name]).length, items.length);
});

test('fuzzy: highlight escapes HTML and marks hits', () => {
  const html = fuzzy.highlight('<a>b', [3], JB.dom.esc);
  assert.equal(html, '&lt;a&gt;<mark>b</mark>');
});
