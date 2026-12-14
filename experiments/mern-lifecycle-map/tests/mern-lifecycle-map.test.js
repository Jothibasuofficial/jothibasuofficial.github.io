/* Unit tests for MERN Lifecycle Map data + core. Run: node --test mern-lifecycle-map/tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
require('../js/data/nodes.js');
require('../js/data/copy.js');
require('../js/data/scenarios.js');
require('../js/core/timeline.js');
require('../js/core/world.js');
require('../js/core/geometry.js');
require('../js/core/format.js');
require('../js/core/lifecycle.js');

const ns = JB.pg.mernLifecycleMap;
const { NODES, ORDER, LINKS, SERVER_ROWS, KINDS, LAYOUTS } = ns.nodes;
const SC = ns.scenarios;
const TL = ns.timeline;
const { worldAt } = ns.world;
const G = ns.geometry;
const F = ns.format;
const Lifecycle = ns.Lifecycle;

const adjacent = (a, b) => LINKS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
const endOf = (sc, id) => { const tl = TL.build(sc.steps); return tl[sc.steps.findIndex((s) => s.id === id)].end; };

/* ------------------------------------------------------------------ data */
test('data: every scenario is well formed', () => {
  assert.deepEqual(SC.map((s) => s.id), ['register', 'profile', 'duplicate']);
  for (const sc of SC) {
    assert.ok(sc.name && sc.short && sc.icon && sc.method && sc.url && sc.summary, sc.id + ' meta');
    const ids = sc.steps.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, sc.id + ' step ids unique');
    assert.ok(sc.steps.length >= 10, sc.id + ' has a full round trip');
    assert.equal(sc.steps[sc.steps.length - 1].kind, 'render', sc.id + ' ends by re-rendering');
    for (const s of sc.steps) {
      const where = sc.id + '/' + s.id;
      assert.ok(KINDS[s.kind], where + ' kind');
      assert.ok(s.duration > 0, where + ' duration');
      assert.ok(s.title && s.insight && s.insight.length > 40, where + ' teaching copy');
      assert.ok(s.log && s.log.text && ['info', 'ok', 'warn', 'err'].includes(s.log.level), where + ' log');
      assert.ok(s.payload && s.payload.label && (s.payload.json || s.payload.live === 'form'), where + ' payload');
      if (s.kind === 'transit') {
        assert.ok(adjacent(s.from, s.to), where + ' hops between linked tiers');
        assert.ok(['request', 'response', 'error'].includes(s.dir), where + ' dir');
        assert.ok(s.label, where + ' packet label');
      } else assert.ok(NODES[s.node], where + ' node');
      if (s.kind === 'type') assert.ok(sc.screen.fields.some((f) => f.id === s.field), where + ' field exists');
      if (s.kind === 'handle') assert.ok(SERVER_ROWS.some((r) => r.id === s.stage), where + ' server row');
      if (s.code) {
        assert.ok(s.code[0] >= 1 && s.code[1] >= s.code[0] && s.code[1] <= sc.code.length, where + ' code range in bounds');
        assert.ok(sc.code[s.code[0] - 1].trim(), where + ' highlights code, not a blank line');
      }
    }
    // the packet must physically make the round trip: browser → … → browser
    const hops = sc.steps.filter((s) => s.kind === 'transit');
    assert.equal(hops[0].from, 'browser');
    assert.equal(hops[hops.length - 1].to, 'browser');
    for (let i = 1; i < hops.length; i++) assert.equal(hops[i].from, hops[i - 1].to, sc.id + ' hops are contiguous');
  }
  assert.equal(SC.byId('profile').id, 'profile');
  assert.equal(SC.byId('nope'), null);
});

test('data: sample emails use example.com and no phone-style numbers appear', () => {
  const text = JSON.stringify(SC);
  assert.ok(!/\+?\d[\d\s-]{8,}\d/.test(text.replace(/\b1[67]\d{8}\b/g, '')), 'no phone-like digit runs (Unix timestamps are exempt)');
  for (const m of text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) assert.match(m, /@example\.com$/);
});

test('data: layouts place every node and keep links straight', () => {
  for (const L of Object.values(LAYOUTS)) {
    for (const id of ORDER) {
      const b = L.nodes[id];
      assert.ok(b, L.id + ' has ' + id);
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= L.w && b.y + b.h <= L.h, L.id + '/' + id + ' inside viewBox');
      assert.ok(['above', 'below'].includes(L.labels[id]));
    }
    for (const [a, b] of LINKS) {
      const s = G.route(L.nodes[a], L.nodes[b], 0);
      assert.ok(s.x1 === s.x2 || s.y1 === s.y2, L.id + ' ' + a + '-' + b + ' is axis aligned');
      assert.ok(G.length(s) > 30, L.id + ' ' + a + '-' + b + ' has visible length');
    }
  }
});

/* ------------------------------------------------------------------ timeline */
test('timeline: cumulative segments, index and boundaries', () => {
  const tl = TL.build([{ duration: 100 }, { duration: 200 }, { duration: 50 }]);
  assert.deepEqual(tl.map((s) => [s.start, s.end]), [[0, 100], [100, 300], [300, 350]]);
  assert.equal(TL.total(tl), 350);
  assert.equal(TL.indexAt(tl, 0), -1);
  assert.equal(TL.indexAt(tl, 1), 0);
  assert.equal(TL.indexAt(tl, 100), 0, 'a boundary belongs to the step that just finished');
  assert.equal(TL.indexAt(tl, 100.5), 1);
  assert.equal(TL.indexAt(tl, 999), 2);
  assert.equal(TL.progressAt(tl, 1, 200), 0.5);
  assert.equal(TL.nextBoundary(tl, 0), 100);
  assert.equal(TL.nextBoundary(tl, 100), 300);
  assert.equal(TL.nextBoundary(tl, 150), 300);
  assert.equal(TL.prevBoundary(tl, 300), 100);
  assert.equal(TL.prevBoundary(tl, 150), 100);
  assert.equal(TL.prevBoundary(tl, 100), 0);
  assert.equal(TL.total([]), 0);
});

/* ------------------------------------------------------------------ world */
test('world: standby before anything happens', () => {
  const sc = SC.byId('register');
  const w = worldAt(sc, null, 0);
  assert.equal(w.index, -1);
  assert.equal(w.ui, 'idle');
  assert.deepEqual(w.fields, { email: '', password: '' });
  assert.deepEqual(w.logs, []);
  assert.equal(w.packet, null);
  assert.equal(w.db.docs, 2);
});

test('world: typing reveals text progressively with a caret, password masked in payload', () => {
  const sc = SC.byId('register');
  const tl = TL.build(sc.steps);
  const half = worldAt(sc, tl, tl[0].duration / 2);
  assert.equal(half.caret, 'email');
  assert.ok(half.fields.email.length > 3 && half.fields.email.length < 15);
  assert.ok('jothibasu@example.com'.startsWith(half.fields.email));
  const pw = worldAt(sc, tl, tl[1].end);
  assert.equal(pw.fields.password, 's3cure-pass!');
  assert.equal(pw.caret, null);
  assert.equal(pw.payload.json.password, '••••••••••••', 'secrets are masked in the inspector');
  assert.equal(pw.payload.json.email, 'jothibasu@example.com');
});

test('world: transit carries a packet between linked tiers', () => {
  const sc = SC.byId('register');
  const tl = TL.build(sc.steps);
  const i = sc.steps.findIndex((s) => s.id === 'req-net');
  const w = worldAt(sc, tl, tl[i].start + tl[i].duration * 0.5);
  assert.deepEqual({ ...w.packet, p: Math.round(w.packet.p * 10) / 10 }, { from: 'browser', to: 'network', dir: 'request', label: 'POST', p: 0.5 });
  assert.equal(w.active, 'network');
  assert.equal(w.sending, 'browser');
  assert.equal(w.ui, 'loading', 'button stays busy while the request is in flight');
});

test('world: registration completes with a stored document, 201 and a success UI', () => {
  const sc = SC.byId('register');
  const w = worldAt(sc, null, Infinity);
  assert.equal(w.complete, true);
  assert.equal(w.index, sc.steps.length - 1);
  assert.equal(w.ui, 'success');
  assert.equal(w.message, 'Account created!');
  assert.equal(w.db.added, 1);
  assert.equal(w.http.status, 201);
  assert.deepEqual(w.visited.sort(), ['browser', 'database', 'network', 'server']);
  assert.deepEqual(w.serverDone, ['parse', 'controller', 'respond']);
  assert.equal(w.logs.length, sc.steps.length + 2, 'start line + one per step + finish line');
  assert.equal(w.logs[0].text, 'Initializing user registration pipeline...');
  assert.equal(w.logs[w.logs.length - 1].text, 'Full-Stack Lifecycle Simulation Finished.');
  assert.ok(w.logs.some((l) => l.text === '[SERVER] POST /api/auth/register - Processing'));
  assert.ok(w.logs.some((l) => l.text === '[DB] COMMITTING TO USERS...'));
  assert.ok(w.logs.some((l) => l.text === '[BROWSER] Account Created!'));
});

test('world: profile uses an index seek and renders the profile', () => {
  const sc = SC.byId('profile');
  const w = worldAt(sc, null, endOf(sc, 'query'));
  assert.equal(w.db.seek, true);
  assert.equal(w.db.target, 1);
  assert.equal(w.db.added, 0, 'reads never write');
  const end = worldAt(sc, null, Infinity);
  assert.equal(end.http.status, 200);
  assert.equal(end.message, 'Jothibasu');
  assert.equal(end.db.seek, false, 'transient highlight clears once the step is over');
  assert.ok(end.logs.some((l) => l.text === '[DB] EXECUTING INDEX SEEK...'));
});

test('world: duplicate email ends in a handled 409', () => {
  const sc = SC.byId('duplicate');
  const w = worldAt(sc, null, Infinity);
  assert.equal(w.db.conflict, true);
  assert.equal(w.db.added, 0);
  assert.equal(w.http.status, 409);
  assert.equal(w.ui, 'error');
  assert.equal(w.outcome, 'error');
  assert.ok(w.logs.filter((l) => l.level === 'err').length >= 3);
  assert.equal(w.logs[w.logs.length - 1].level, 'warn');
});

test('world: pure and deterministic (same input, same output; input not mutated)', () => {
  const sc = SC.byId('register');
  const before = JSON.stringify(sc);
  for (const t of [0, 333, 4321, 9999, Infinity]) assert.deepEqual(worldAt(sc, null, t), worldAt(sc, null, t));
  assert.equal(JSON.stringify(sc), before);
});

/* ------------------------------------------------------------------ geometry */
test('geometry: lanes separate requests from responses', () => {
  const a = { x: 0, y: 0, w: 100, h: 50 }, b = { x: 300, y: 0, w: 100, h: 50 }, c = { x: 0, y: 300, w: 100, h: 50 };
  const req = G.route(a, b, G.laneOf('request'));
  const res = G.route(b, a, G.laneOf('response'));
  assert.equal(req.axis, 'x');
  assert.equal(req.y1, 25 - G.LANE);
  assert.equal(res.y1, 25 + G.LANE);
  assert.equal(req.x1, 106);
  assert.equal(res.x1, 294, 'response starts at b and heads back to a');
  const down = G.route(a, c, -1);
  assert.equal(down.axis, 'y');
  assert.equal(down.x1, 50 - G.LANE);
  assert.equal(G.laneOf('error'), 1);
  assert.equal(G.laneOf(null), 0);
  const p = G.pointAt(req, 0.5);
  assert.equal(p.x, 200);
  assert.equal(p.angle, 0);
  assert.equal(G.pointAt(res, 0).angle, 180);
  assert.equal(G.pointAt(req, 2).x, req.x2, 'clamped');
  assert.ok(G.pillWidth('insert') > G.pillWidth('ack'));
});

/* ------------------------------------------------------------------ format */
test('format: JSON and JS highlighting is escaped and classed', () => {
  const html = F.jsonHtml({ a: '<b>', n: 2, ok: true, z: null });
  assert.match(html, /<span class="k">&quot;a&quot;<\/span>:/);
  assert.match(html, /<span class="s">&quot;&lt;b&gt;&quot;<\/span>/);
  assert.match(html, /<span class="n">2<\/span>/);
  assert.match(html, /<span class="b">true<\/span>/);
  assert.match(html, /<span class="b">null<\/span>/);
  assert.ok(!html.includes('<b>'));
  const js = F.jsHtml("const x = await f('<a>', 12); // done");
  assert.match(js, /<span class="kw">const<\/span>/);
  assert.match(js, /<span class="kw">await<\/span>/);
  assert.match(js, /<span class="s">&#39;&lt;a&gt;&#39;<\/span>/);
  assert.match(js, /<span class="n">12<\/span>/);
  assert.match(js, /<span class="c">\/\/ done<\/span>/);
  assert.equal(F.jsHtml(''), '');
  assert.equal(F.clock(1234), '+1.23s');
  assert.equal(F.secs(16250), '16.3s');
});

/* ------------------------------------------------------------------ engine */
test('engine: plays to completion with events in order', () => {
  const e = new Lifecycle(SC);
  const seen = [];
  e.on('play', () => seen.push('play'));
  e.on('step', (s) => seen.push('step:' + s.index));
  e.on('complete', (w) => seen.push('complete:' + w.http.status));
  assert.equal(e.status, 'idle');
  e.advance(500);
  assert.equal(e.t, 0, 'time does not move while idle');
  e.play();
  assert.equal(e.status, 'running');
  for (let i = 0; i < 2000 && e.playing; i++) e.advance(16);
  assert.equal(e.status, 'complete');
  assert.equal(seen[0], 'play');
  assert.equal(seen[1], 'step:0');
  assert.equal(seen[seen.length - 1], 'complete:201');
  assert.equal(seen.filter((s) => s.startsWith('step:')).length, e.count, 'one step event per step at 60 fps');
  e.play();
  assert.equal(e.t, 0, 'play after complete replays from the start');
});

test('engine: speed scales time; only supported speeds', () => {
  const e = new Lifecycle(SC, { speed: 2 });
  assert.equal(e.speed, 2);
  e.play().advance(100);
  assert.equal(e.t, 200);
  e.setSpeed(0.5).advance(100);
  assert.equal(e.t, 250);
  assert.throws(() => e.setSpeed(3), RangeError);
  e.setSpeed(4); e.cycleSpeed();
  assert.equal(e.speed, 0.5, 'cycle wraps');
  assert.equal(new Lifecycle(SC, { speed: 7 }).speed, 1, 'bad persisted speed falls back');
});

test('engine: pause at each step stops on boundaries', () => {
  const e = new Lifecycle(SC, { autoPause: true });
  const pauses = [];
  e.on('pause', (p) => pauses.push(p.auto));
  e.play().advance(5000);
  assert.equal(e.t, e.tl[0].end);
  assert.equal(e.status, 'paused');
  assert.deepEqual(pauses, [true]);
  e.play().advance(5000);
  assert.equal(e.t, e.tl[1].end);
  e.setAutoPause(false).play().advance(1e9);
  assert.equal(e.status, 'complete');
});

test('engine: step, seek, end, reset and scenario switching', () => {
  const e = new Lifecycle(SC, { scenario: 'profile' });
  assert.equal(e.scenario.id, 'profile');
  e.stepForward();
  assert.equal(e.index, 0);
  assert.equal(e.t, e.tl[0].end);
  e.stepForward().stepForward();
  assert.equal(e.index, 2);
  e.stepBack();
  assert.equal(e.index, 1);
  e.seek(e.tl[3].start + 10);
  assert.equal(e.index, 3);
  e.stepBack();
  assert.equal(e.t, e.tl[2].end, 'back from mid-step lands on its start');
  e.seekStep(5);
  assert.equal(e.index, 5);
  assert.equal(e.world().step.id, 'query');
  e.end();
  assert.equal(e.status, 'complete');
  e.reset();
  assert.equal(e.status, 'idle');
  e.stepBack();
  assert.equal(e.t, 0, 'cannot go before standby');
  e.seek(-50); assert.equal(e.t, 0);
  e.seek(1e9); assert.equal(e.t, e.total);
  assert.equal(e.firstStepAt('database'), 4, 'the hop into the database counts');
  assert.equal(e.firstStepAt('network'), 1);
  let loaded = null;
  e.on('load', (sc) => { loaded = sc.id; });
  e.play().load('duplicate');
  assert.equal(loaded, 'duplicate');
  assert.equal(e.playing, false, 'loading stops playback');
  assert.equal(e.t, 0);
  assert.throws(() => e.load('nope'), RangeError);
  assert.equal(new Lifecycle(SC, { scenario: 'nope' }).scenario.id, 'register', 'unknown persisted scenario falls back');
});

test('engine: settledWorld shows the end of the current step', () => {
  const e = new Lifecycle(SC);
  e.seek(e.tl[0].duration / 3);
  assert.notEqual(e.world().fields.email, 'jothibasu@example.com');
  assert.equal(e.settledWorld().fields.email, 'jothibasu@example.com');
  assert.equal(e.world(), e.world(), 'memoised per time');
});
