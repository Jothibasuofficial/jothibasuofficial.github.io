/** Unit tests: js-visualize, event loop. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { P, run, out, types } = require('./support');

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
