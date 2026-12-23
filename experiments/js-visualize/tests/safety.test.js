/** Unit tests: js-visualize, safety. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { run, out, P } = require('./support');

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
