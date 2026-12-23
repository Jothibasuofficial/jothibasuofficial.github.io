/** Unit tests: js-visualize, presets. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { P, run } = require('./support');

/* ---------------- data ---------------- */
test('presets: 9 examples, unique ids, both languages, the 4 originals first', () => {
  const ps = P.presets.presets;
  assert.equal(ps.length, 9);
  assert.deepEqual(ps.slice(0, 4).map((p) => p.id), ['primitives', 'loops', 'arrays', 'eventloop']);
  assert.equal(new Set(ps.map((p) => p.id)).size, ps.length);
  ps.forEach((p) => { assert.ok(p.label.en && p.label.ta, p.id); assert.ok(p.code.length > 20); });
  assert.equal(P.presets.byId('nope'), null);
});

test('every preset runs cleanly and prints exactly its documented output', () => {
  P.presets.presets.forEach((p) => {
    const r = run(p.code);
    assert.equal(r.error, null, p.id);
    assert.equal(r.limited, false, p.id);
    assert.equal(r.steps[r.steps.length - 1].type, 'done', p.id);
    assert.deepEqual(r.steps[r.steps.length - 1].logs.map((l) => l.text), p.output, p.id);
  });
});

test('i18n: Tamil covers every English UI key and narration template', () => {
  const keys = (o, pre) => Object.keys(o).flatMap((k) => (typeof o[k] === 'object' ? keys(o[k], pre + k + '.') : [pre + k]));
  assert.deepEqual(keys(P.i18n.ta.ui, '').sort(), keys(P.i18n.en.ui, '').sort());
  assert.deepEqual(Object.keys(P.i18n.ta.steps).sort(), Object.keys(P.i18n.en.steps).sort());
});

/* ---------------- lexer / parser ---------------- */
test('lexer: numbers, strings with escapes, templates, comments, line numbers', () => {
  const t = P.lexer.tokenize('let a = 0x1F + 1_000; // c\nconst s = "a\\nb" + `x${a}y`;');
  assert.equal(t.find((x) => x.raw === '0x1F').value, 31);
  assert.equal(t.find((x) => x.raw === '1_000').value, 1000);
  assert.equal(t.find((x) => x.type === 'string').value, 'a\nb');
  const tpl = t.find((x) => x.type === 'template');
  assert.deepEqual(tpl.value.quasis, ['x', 'y']);
  assert.equal(tpl.line, 2);
  assert.ok(t.find((x) => x.value === 'const').nl, 'newline flag for ASI');
  assert.throws(() => P.lexer.tokenize('"open'), /Unterminated/);
  assert.equal(P.lexer.tokenize('"open\nx', { tolerant: true })[0].type, 'error');
});

test('parser: precedence, arrows, async, optional chaining, ASI, positions', () => {
  const ast = P.parser.parse('const f = async (a, b = 2) => a + b * 3\nlet o = { m() { return this }, [k]: 1, s }\nx?.y.z');
  assert.equal(ast.body.length, 3);
  const fn = ast.body[0].decls[0].init;
  assert.equal(fn.type, 'Function'); assert.ok(fn.isArrow && fn.isAsync && fn.isExpr);
  assert.equal(fn.name, 'f'); assert.equal(fn.body.op, '+'); assert.equal(fn.body.right.op, '*');
  assert.equal(ast.body[1].line, 2);
  assert.equal(ast.body[2].expr.type, 'Chain');
  assert.equal(P.parser.parse('a ** b ** c').body[0].expr.right.op, '**', '** is right-associative');
});
