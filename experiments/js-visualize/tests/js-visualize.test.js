/**
 * Unit tests for JS-Visualizer Pro: data/ + core/ (lexer, parser, interpreter,
 * event loop ordering, narrator, highlighter, session, auto player).
 *   node --test js-visualize/tests/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
['data/presets', 'data/i18n', 'core/lexer', 'core/parser', 'core/values', 'core/interpreter', 'core/narrator', 'core/session', 'core/highlight'].forEach((f) => require('../js/' + f + '.js'));

const P = JB.pg.jsVisualize;
const run = (src, opts) => new P.Interpreter(opts).run(src);
const out = (src) => { const r = run(src); assert.equal(r.error, null, r.error && r.error.message); const last = r.steps[r.steps.length - 1]; return last.logs.map((l) => l.text); };
const types = (r) => r.steps.map((s) => s.type);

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

test('event loop: timers fire by delay on a virtual clock; microtasks inside tasks drain first', () => {
  const r = run(P.presets.byId('ordering').code);
  const fires = r.steps.filter((s) => s.type === 'timer-fire');
  assert.deepEqual(fires.map((s) => s.now), [0, 100]);
  assert.equal(fires[1].params.advanced, 100);
  assert.equal(r.steps[r.steps.length - 1].stats.micro, 2);
  assert.equal(r.steps[r.steps.length - 1].stats.macro, 2);
  assert.deepEqual(out('const id = setTimeout(() => console.log("no"), 10); clearTimeout(id); setTimeout(() => console.log("yes"), 20)'), ['yes']);
  assert.deepEqual(out('let n = 0; const id = setInterval(() => { n++; console.log("tick " + n); if (n === 3) clearInterval(id) }, 50)'), ['tick 1', 'tick 2', 'tick 3']);
});

test('promises: spec ordering, including the extra ticks for resolving with a promise', () => {
  const src = 'const p = Promise.resolve(1);\nasync function g() { return p }\ng().then((v) => console.log("g", v));\np.then(() => console.log("p1")).then(() => console.log("p2")).then(() => console.log("p3"));';
  assert.deepEqual(out(src), ['p1', 'p2', 'g 1', 'p3']);
  assert.deepEqual(out('Promise.all([1, Promise.resolve(2), new Promise((r) => setTimeout(() => r(3), 5))]).then((v) => console.log(v))'), ['[1, 2, 3]']);
  assert.deepEqual(out('Promise.race([new Promise((r) => setTimeout(() => r("slow"), 50)), new Promise((r) => setTimeout(() => r("fast"), 10))]).then(console.log)'), ['fast']);
});

test('async/await: await always yields, frames leave and return, rejections become catchable', () => {
  const r = run(P.presets.byId('asyncawait').code);
  const aw = r.steps.find((s) => s.type === 'await');
  assert.deepEqual(aw.stack.map((f) => f.name), ['(global)'], 'the async frame left the stack');
  assert.equal(aw.micro.length, 1, 'resume is queued (awaited promise already fulfilled)');
  const resume = r.steps.find((s) => s.type === 'resume');
  assert.deepEqual(resume.stack.map((f) => f.name), ['loadProfile()']);
  assert.deepEqual(out('async function f() { throw new TypeError("bad") }\nf().catch((e) => console.log("got " + e.name));\nasync function h() { try { await Promise.reject(new Error("x")) } catch (e) { return "handled " + e.message } }\nh().then(console.log)'), ['got TypeError', 'handled x']);
});

test('errors: uncaught exceptions end the task; unhandled rejections are reported', () => {
  const logs = run('setTimeout(() => console.log("next task still runs"), 0);\nnull.x;').steps.pop().logs;
  assert.equal(logs[0].level, 'error');
  assert.match(logs[0].text, /Uncaught TypeError: Cannot read properties of null \(reading 'x'\)/);
  assert.equal(logs[1].text, 'next task still runs');
  const r = run('Promise.reject(new Error("boom"))');
  assert.ok(types(r).includes('unhandled'));
  assert.equal(r.steps.pop().logs[0].text, 'Uncaught (in promise) Error: boom');
});

test('memory snapshots: scopes like DevTools, heap objects with stable ids, TDZ markers', () => {
  const r = run(P.presets.byId('arrays').code);
  const last = r.steps[r.steps.length - 2];
  const g = last.scopes.find((s) => s.kind === 'global');
  const inv = g.vars.find((v) => v.name === 'inventory');
  assert.equal(inv.type, 'array'); assert.ok(inv.ref);
  const obj = last.heap.find((o) => o.id === inv.ref);
  assert.deepEqual(obj.entries.map((e) => e.text), ['"🗡️ Sword"', '"🧪 Elixir"']);
  const start = run('let a = 1; function f(x) { let y = x; return y }\nf(2)').steps;
  assert.equal(start[0].scopes[0].vars.find((v) => v.name === 'a').tdz, true);
  const inF = start.find((s) => s.type === 'call');
  assert.deepEqual(inF.scopes.map((s) => s.kind), ['local', 'global']);
  const clo = run('function outer() { const secret = 42; return () => secret }\nconst fn = outer();\nfn()').steps.find((s) => s.type === 'call' && s.params.name === '(anonymous)');
  assert.deepEqual(clo.scopes.map((s) => s.kind), ['closure', 'global']);
});

test('safety: infinite loops stop at the step budget; the sandbox has no page access', () => {
  const r = run('while (true) {}', { maxSteps: 200 });
  assert.equal(r.limited, true);
  assert.equal(r.steps.length, 201);
  assert.equal(r.steps[200].type, 'limit');
  assert.deepEqual(out('try { document } catch (e) { console.log(e.message) }'), ['document is not defined']);
  assert.deepEqual(out('try { Function("return 1")() } catch (e) { console.log(e.name) }'), ['EvalError']);
  assert.equal(run('let x = ;').error.line, 1);
});

test('determinism: the same program always yields the same timeline', () => {
  const src = P.presets.byId('ordering').code + '\nconsole.log(Math.random(), Date.now())';
  assert.deepEqual(JSON.stringify(run(src).steps), JSON.stringify(run(src).steps));
});

/* ---------------- narrator / highlighter ---------------- */
test('narrator: picks the right variant and fills placeholders in both languages', () => {
  const r = run(P.presets.byId('eventloop').code);
  const then = r.steps.find((s) => s.type === 'then-register');
  assert.equal(P.narrator.keyFor(then), 'then-register.settled');
  assert.match(P.narrator.narrate(then, 'en'), /already fulfilled/);
  assert.match(P.narrator.narrate(then, 'ta'), /நிறைவேறியது/);
  r.steps.forEach((s) => ['en', 'ta'].forEach((l) => assert.doesNotMatch(P.narrator.narrate(s, l), /\{\w+\}/, s.type + ' ' + l)));
  assert.equal(P.narrator.ui('ta', 'stackHead'), 'அழைப்பு அடுக்கு');
  assert.equal(P.narrator.ui('en', 'toastTraced', { n: 7 }), 'Traced 7 steps');
  assert.equal(P.narrator.format('{a}-{b}', { a: 1 }), '1-{b}');
});

test('every step type of every preset has narration in both languages', () => {
  P.presets.presets.forEach((p) => run(p.code).steps.forEach((s) => ['en', 'ta'].forEach((l) => {
    const text = P.narrator.narrate(s, l);
    assert.ok(text && text !== s.type, p.id + ':' + s.type);
    assert.doesNotMatch(text, /\{\w+\}/, p.id + ':' + s.type + ':' + l);
  })));
});

test('highlighter: escapes everything, classifies tokens, survives broken code', () => {
  const html = P.highlight.highlight('const a = "<b>"; // hi\nfoo(1)');
  assert.match(html, /<span class="tk-kw">const<\/span>/);
  assert.match(html, /<span class="tk-str">&quot;&lt;b&gt;&quot;<\/span>/);
  assert.match(html, /<span class="tk-com">\/\/ hi<\/span>/);
  assert.match(html, /<span class="tk-fn">foo<\/span>/);
  assert.match(html, /<span class="tk-num">1<\/span>/);
  assert.doesNotMatch(html, /<b>/);
  const broken = P.highlight.highlight('let s = "open\nnext');
  assert.match(broken, /tk-err/);
  assert.equal(broken.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"'), 'let s = "open\nnext');
});

/* ---------------- session / auto player ---------------- */
test('session: load, navigate, clamp, clear and report errors', () => {
  const s = new P.session.Session();
  const seen = [];
  s.on('step', (e) => seen.push(e.index));
  const res = s.load(P.presets.byId('primitives').code);
  assert.ok(res.ok); assert.equal(s.index, 0); assert.equal(s.canPrev, false);
  s.next(); s.next(); s.prev();
  assert.deepEqual(seen, [0, 1, 2, 1]);
  s.last(); assert.equal(s.atEnd, true); assert.equal(s.next(), false);
  s.go(-5); assert.equal(s.index, 0);
  s.clear(); assert.equal(s.loaded, false);
  const bad = s.load('let x = ;');
  assert.equal(bad.ok, false); assert.equal(bad.error.name, 'SyntaxError');
});

test('auto player: deterministic schedule, speed, end and restart', () => {
  const q = [];
  const s = new P.session.Session();
  s.load(P.presets.byId('primitives').code);
  const p = new P.session.AutoPlayer(s, { base: 1000, schedule: (fn, ms) => { q.push({ fn, ms }); return q.length; }, cancel: () => {} });
  const events = [];
  ['play', 'pause', 'end', 'speed'].forEach((e) => p.on(e, () => events.push(e)));
  p.setSpeed(2);
  assert.equal(p.interval, 500);
  p.play();
  assert.equal(q[0].ms, 500);
  while (p.playing) q.shift().fn();
  assert.equal(s.atEnd, true);
  assert.deepEqual(events, ['speed', 'play', 'pause', 'end']);
  p.play();
  assert.equal(s.index, 0, 'playing at the end restarts from the first step');
  p.toggle();
  assert.equal(p.playing, false);
});
