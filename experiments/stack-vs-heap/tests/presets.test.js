/** Unit tests: stack-vs-heap, presets. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { presets, config, run, lexer, instrumenter } = require('./support');

/* ---------------------------------------------------------------- data */
test('presets: 13 unique examples, each with code, title, icon and lesson', () => {
  assert.equal(presets.list.length, 13);
  assert.equal(new Set(presets.list.map((p) => p.id)).size, 13);
  presets.list.forEach((p) => { assert.ok(p.title && p.icon.startsWith('fa-') && p.code.length > 10 && p.lesson.length > 40, p.id); });
  assert.equal(presets.byId('nope'), null);
  assert.ok(presets.byId(presets.defaultId));
});

test('presets: the nine original examples keep their ids', () => {
  assert.deepEqual(presets.list.slice(0, 9).map((p) => p.id), ['primitives', 'references', 'sharing', 'equality', 'arrays', 'gc', 'circular', 'deepNested', 'memoryLeak']);
});

test('every preset traces without errors, deep mode, within limits', () => {
  presets.list.forEach((p) => {
    const t = run(p.code);
    assert.equal(t.ok, true, p.id + ': ' + JSON.stringify(t.error));
    assert.equal(t.mode, 'deep', p.id);
    assert.ok(t.steps.length >= 3 && t.steps.length < config.limits.maxSteps, p.id);
    assert.equal(t.steps[0].kind, 'start');
  });
});

/* ---------------------------------------------------------------- lexer */
test('lexer: strings, templates, comments and regex never leak brackets', () => {
  const toks = lexer.tokenize('let s = "a { ("; // ) }\nlet t = `x ${ {a:1}.a } ]`; let r = /[}]/g;');
  const punct = toks.filter((t) => t.type === 'punct').map((t) => t.value).join('');
  assert.equal(punct, '=;=;=;');
  assert.deepEqual(toks.filter((t) => t.type === 'comment').map((t) => t.value), ['// ) }']);
  assert.equal(toks.find((t) => t.type === 'regex').value, '/[}]/g');
  assert.equal(toks.find((t) => t.type === 'template').line, 2);
});

test('lexer: keywords vs literals vs property names; never throws on junk', () => {
  const toks = lexer.tokenize('const x = obj.let ?? null');
  assert.deepEqual(toks.filter(lexer.isSignificant).map((t) => t.type), ['keyword', 'ident', 'punct', 'ident', 'punct', 'ident', 'punct', 'literal']);
  assert.doesNotThrow(() => lexer.tokenize('"unterminated\n`also /* nope'));
  assert.equal(lexer.tokenize('a / b / c').filter((t) => t.type === 'regex').length, 0);
});

/* ---------------------------------------------------------------- instrumenter */
test('instrumenter: declaration names include destructuring, defaults and rest', () => {
  const names = (src) => instrumenter.declaredNames(lexer.tokenize(src).filter(lexer.isSignificant));
  assert.deepEqual(names('let a = 1, b = f(x, y);'), ['a', 'b']);
  assert.deepEqual(names('const { p, q: r, s = 2, ...rest } = o;'), ['p', 'r', 's', 'rest']);
  assert.deepEqual(names('var [m, , n = 3] = arr'), ['m', 'n']);
});
