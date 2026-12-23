/** Unit tests: js-visualize, parser. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { P, out, run, types } = require('./support');

test('parser: clear SyntaxErrors with line numbers for bad or unsupported code', () => {
  const err = (src) => { try { P.parser.parse(src); } catch (e) { return e; } assert.fail('expected error for ' + src); };
  const e = err('let a = 1;\nlet b = ;');
  assert.equal(e.name, 'SyntaxError'); assert.equal(e.line, 2);
  assert.match(err('class A {}').message, /Classes are not supported/);
  assert.match(err('function f() { await x }').message, /await is only valid in async functions/);
  assert.match(err('return 1').message, /Illegal return/);
  assert.match(err('const x;').message, /Missing initializer/);
  assert.match(err('const [a] = b').message, /Destructuring/);
});

/* ---------------- interpreter semantics ---------------- */
test('interpreter: scoping, hoisting, closures, TDZ and const', () => {
  assert.deepEqual(out('console.log(typeof f, v); var v = 1; function f() {}'), ['function undefined']);
  assert.deepEqual(out('function counter() { let n = 0; return () => ++n; } const c = counter(); c(); console.log(c());'), ['2']);
  assert.deepEqual(out('try { x; } catch (e) { console.log(e.name + ": " + e.message) } let x = 1;'), ["ReferenceError: Cannot access 'x' before initialization"]);
  assert.deepEqual(out('const k = 1; try { k = 2 } catch (e) { console.log(e.message) }'), ['Assignment to constant variable.']);
  assert.deepEqual(out('let s = 0; for (const v of [1, 2, 3]) { if (v === 2) continue; s += v } console.log(s)'), ['4']);
  assert.deepEqual(out('let i = 0; do { i++ } while (i < 3); console.log(i)'), ['3']);
});

test('interpreter: values, coercion and built-ins behave like JavaScript', () => {
  assert.deepEqual(out('console.log("5" + 3, "5" - 3, [1,2] + "", 1 == "1", null == 0, typeof null, 0.1 + 0.2 === 0.3)'), ['53 2 1,2 true false object false']);
  assert.deepEqual(out('const a = [3, 1, 2]; a.sort((x, y) => x - y); console.log(a.map((x) => x * 2).filter((x) => x > 2).reduce((s, x) => s + x, 0))'), ['10']);
  assert.deepEqual(out('const o = { a: 1, b: { c: [1, "x"] } }; console.log(o, JSON.stringify(o), o?.z?.q)'), ['{a: 1, b: {c: [1, "x"]}} {"a":1,"b":{"c":[1,"x"]}} undefined']);
  assert.deepEqual(out('function P(n) { this.n = n } const p = new P(4); console.log(p.n, p instanceof P, `t${p.n + 1}`)'), ['4 true t5']);
  assert.deepEqual(out('console.log("abc".toUpperCase().split("").join("-"), Math.max(...[1, 9, 3]))'), ['A-B-C 9']);
});

test('interpreter: call stack frames push and pop; recursion depth is capped', () => {
  const r = run(P.presets.byId('callstack').code);
  const depths = r.steps.map((s) => s.stack.length);
  assert.equal(Math.max.apply(null, depths), 3, 'global > sumOfSquares > square');
  const deepest = r.steps.find((s) => s.stack.length === 3);
  assert.deepEqual(deepest.stack.map((f) => f.name), ['(global)', 'sumOfSquares()', 'square()']);
  assert.deepEqual(out('function f() { return f() } try { f() } catch (e) { console.log(e.name) }'), ['RangeError']);
});

test('event loop: sync, then ALL microtasks, then one macrotask at a time', () => {
  const r = run(P.presets.byId('eventloop').code);
  assert.deepEqual(types(r).filter((t) => /pick|timer-fire|script-end|done/.test(t)), ['script-end', 'pick-micro', 'timer-fire', 'pick-macro', 'done']);
  const reg = r.steps.find((s) => s.type === 'timer-register');
  assert.equal(reg.webapis.length, 1);
  assert.deepEqual(reg.stack.map((f) => f.name), ['(global)', 'setTimeout']);
  const fire = r.steps.find((s) => s.type === 'timer-fire');
  assert.equal(fire.macro.length, 1); assert.equal(fire.webapis.length, 0);
  const end = r.steps.find((s) => s.type === 'script-end');
  assert.equal(end.stack.length, 0); assert.equal(end.micro.length, 1);
});
