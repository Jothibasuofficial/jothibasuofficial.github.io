/** Unit tests: devops-tycoon, engine. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { running, collect, Simulation } = require('./support');

test('engine: deterministic for a seed and frame-rate independent', () => {
  const a = running({ seed: 42 }); const b = running({ seed: 42 }); const c = running({ seed: 43 });
  for (let i = 0; i < 300; i++) a.tick(1 / 60);       // 5 s at 60 fps
  for (let i = 0; i < 150; i++) b.tick(1 / 30);       // 5 s at 30 fps
  c.advance(5);
  assert.equal(a.elapsed, b.elapsed);
  assert.equal(a.traffic, b.traffic);
  assert.deepEqual(a.history.traffic, b.history.traffic);
  assert.notEqual(a.traffic, c.traffic);
});

test('engine: passive income of $20/s and one sample every 0.25 s', () => {
  const sim = running();
  sim.advance(3);
  assert.equal(sim.uptime, 3);
  assert.equal(sim.budget, 1060);
  assert.equal(sim.history.traffic.length, 12);
});

test('engine: traffic follows base + growth + sine + noise', () => {
  const sim = running({ seed: 3 });
  sim.advance(20);
  const tr = sim.scenario.traffic;
  const lo = tr.base + tr.growth * 20 - tr.amplitude;
  const hi = tr.base + tr.growth * 20 + tr.amplitude + tr.noise;
  assert.ok(sim.traffic >= lo && sim.traffic <= hi, sim.traffic);
});

test('engine: round-robin split with Chennai\'s 2x regional peak; the vault idles', () => {
  const sim = running();
  sim.advance(1);
  const [us, eu, ch, vault] = sim.nodes;
  assert.ok(Math.abs(us.inflow - eu.inflow) < 1e-6);
  assert.ok(Math.abs(ch.inflow - 2 * us.inflow) < 1e-6);
  assert.equal(vault.inflow, 0);
});

test('engine: an idle operator loses Peak Surge; health burns only above 500 dropped req/s', () => {
  const sim = running({ seed: 7 });
  const ends = collect(sim, 'end');
  sim.advance(200);
  assert.equal(sim.phase, 'lost');
  assert.equal(ends.length, 1);
  assert.equal(ends[0].title, 'OUTAGE: CRITICAL FAILURE');
  assert.match(ends[0].body, /^System backbone collapsed at 00:00:\d\d\. Distributed nodes have entered safe-mode lockdown\.$/);
  assert.ok(sim.uptime > 15 && sim.uptime < 120, String(sim.uptime));
  assert.equal(sim.tick(1), 0, 'no more ticks after the end');
});

test('engine: surviving the goal wins with the original victory copy', () => {
  const sim = running();
  sim.nodes.forEach((n) => { n.capacity = 1e6; });
  const ends = collect(sim, 'end');
  sim.advance(130);
  assert.equal(sim.phase, 'won');
  assert.equal(sim.uptime, 120);
  assert.equal(ends[0].title, 'VICTORY: SYSTEM STABLE');
  assert.match(ends[0].body, /navigated the peak surge with zero critical failures/);
});

test('engine: HQ hints fire once at their second and are logged as HQ COMMS', () => {
  const sim = running();
  const hints = collect(sim, 'hint'); const logs = collect(sim, 'log');
  sim.nodes.forEach((n) => { n.capacity = 1e6; });
  sim.advance(13);
  assert.deepEqual(hints.map((h) => h.id), ['h1', 'h2']);
  assert.ok(logs.some((l) => l.level === 'hq' && l.text.startsWith('HQ COMMS: SRE: We need capital.')));
});

test('engine: target selection toggles and validates', () => {
  const sim = new Simulation();
  const ev = collect(sim, 'target');
  assert.equal(sim.select('eu-west'), 'eu-west');
  assert.equal(sim.select('eu-west'), null);
  sim.select('in-chennai'); sim.select(null);
  assert.deepEqual(ev, ['eu-west', null, 'in-chennai', null]);
  assert.throws(() => sim.select('mars-1'), RangeError);
});
