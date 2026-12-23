/** Unit tests: mern-lifecycle-map, geometry. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { ns, G, SC, Lifecycle } = require('./support');

const F = ns.format;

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
