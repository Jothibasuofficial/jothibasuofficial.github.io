/** Unit tests: the playground catalogue (single source of truth) and its query API. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const JB = require('../helpers/jb');
const { Catalog } = JB.catalog;
const list = globalThis.PLAYGROUND_CATALOG;
const EXP = path.join(__dirname, '..', '..');

test('catalogue is valid and every live path exists on disk', () => {
  assert.deepEqual(Catalog.validate(list), []);
  list.filter((e) => e.status === 'live').forEach((e) => assert.ok(fs.existsSync(path.join(EXP, e.path, 'index.html')), e.path));
});

test('every live playground folder declares the matching data-playground id', () => {
  list.filter((e) => e.status === 'live' && e.shell !== false).forEach((e) => {
    const html = fs.readFileSync(path.join(EXP, e.path, 'index.html'), 'utf8');
    assert.match(html, new RegExp('data-playground="' + e.id + '"'), e.id + ' index.html must have <body data-playground="' + e.id + '">');
  });
});

test('validate() reports each kind of problem', () => {
  const errs = Catalog.validate([
    { id: 'Bad Id', name: 'x', category: 'c', status: 'live', icon: 'bolt', color: 'red', summary: 's', tags: [] },
    { id: 'dup', name: 'x', category: 'c', status: 'weird', icon: 'fa-x', color: '#000000', summary: 's', tags: ['t'] },
    { id: 'dup', name: 'x', category: 'c', status: 'soon', icon: 'fa-x', color: '#000000', summary: 's', tags: ['t'] },
  ]).join('\n');
  [/kebab-case/, /color must be/, /icon must be/, /need a path/, /need a cta/, /tags must be/, /unknown status/, /duplicate id/].forEach((re) => assert.match(errs, re));
});

test('categories() counts per category with an All bucket first', () => {
  const cats = new Catalog(list).categories();
  assert.equal(cats[0].name, 'All');
  assert.equal(cats[0].count, list.length);
  assert.equal(cats.slice(1).reduce((s, c) => s + c.count, 0), list.length);
});

test('neighbors() wraps around live playgrounds only', () => {
  const c = new Catalog(list);
  const live = c.live();
  const first = c.neighbors(live[0].id);
  assert.equal(first.prev.id, live[live.length - 1].id);
  assert.equal(first.next.id, live[1].id);
  assert.equal(c.neighbors('sorting-lab').prev, null); // not live
});

test('filter(): AND search over name/category/summary/tags, plus category', () => {
  const c = new Catalog(list);
  assert.deepEqual(c.filter('event loop').map((e) => e.id), ['js-visualize']);
  assert.ok(c.filter('MONGODB').length >= 2); // case-insensitive
  assert.deepEqual(c.filter('', 'Databases').map((e) => e.id), ['mongo-architect']);
  assert.deepEqual(c.filter('react zzz'), []);
  assert.equal(c.filter('  ').length, list.length);
});

test('href() resolves from any depth', () => {
  const c = new Catalog(list);
  const e = c.byId('osi-model');
  assert.equal(c.href(e, 0), 'osi-model/');
  assert.equal(c.href(e, 1), '../osi-model/');
  assert.equal(c.href(c.byId('dom-tree'), 1), null);
});
