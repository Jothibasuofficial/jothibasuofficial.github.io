/** Unit tests: devops-tycoon, regions. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { NS, F, Simulation } = require('./support');

/* ---------------------------------------------------------------- data */
test('regions: the four original clusters with their original capacities and traits', () => {
  assert.deepEqual(NS.regions.map((r) => [r.id, r.capacity]), [['us-east', 1500], ['eu-west', 1200], ['in-chennai', 1000], ['in-dharmapuri', 4000]]);
  const ch = NS.regions.find((r) => r.id === 'in-chennai');
  assert.equal(ch.multiplier, 2); assert.equal(ch.recovery, 1.5);
  const vault = NS.regions.find((r) => r.vault);
  assert.equal(vault.id, 'in-dharmapuri'); assert.equal(vault.multiplier, 0.5);
  assert.equal(NS.regions.filter((r) => r.vault).length, 1);
});

test('commands: original costs, unique shortcut keys that avoid the reserved ones', () => {
  const C = NS.commands.byId;
  assert.deepEqual([C.autoScale.cost, C.caching.cost, C.flush.cost, C.routeDharmapuri.cost, C.aiBalancer.cost, C.processJobs.cost], [400, 250, 100, 600, 800, 0]);
  assert.equal(C.processJobs.reward, 150);
  assert.equal(C.flush.cooldown, 20); assert.equal(C.routeDharmapuri.duration, 15); assert.equal(C.aiBalancer.duration, 40); assert.equal(C.caching.duration, 25);
  const keys = NS.commands.list.map((c) => c.key);
  assert.equal(new Set(keys).size, keys.length);
  ['?', '[', ']', 'd', 'r', 'k', 'h', '0', '1', '2', '3', '4'].forEach((k) => assert.ok(!keys.includes(k), 'key clash: ' + k));
  NS.commands.list.forEach((c) => { assert.ok(c.label && c.desc && c.lesson && c.icon); assert.ok(NS.commands.groups.some((g) => g.id === c.group)); });
});

test('scenarios: Peak Surge keeps the original 120 s goal and the five HQ hints verbatim', () => {
  const surge = NS.scenarios.byId('surge');
  assert.equal(surge.goal, 120);
  assert.deepEqual(surge.hints.map((h) => h.at), [5, 12, 32, 60, 100]);
  assert.match(surge.hints[1].text, /^SPIKE ALERT: Target IN-Chennai and 'Auto-Scale' immediately/);
  assert.equal(NS.scenarios.byId('sandbox').goal, null);
  NS.scenarios.list.forEach((s) => (s.spikes || []).forEach((sp) => assert.ok(!sp.region || NS.regions.some((r) => r.id === sp.region))));
});

/* ---------------------------------------------------------------- format */
test('format: clock, money, short', () => {
  assert.equal(F.clock(0), '00:00:00');
  assert.equal(F.clock(125.9), '00:02:05');
  assert.equal(F.clock(3725), '01:02:05');
  assert.equal(F.money(1000), '$1,000');
  assert.equal(F.money(-400), '-$400');
  assert.equal(F.short(120), '2:00');
});

/* ---------------------------------------------------------------- engine */
test('engine: boots in briefing with the original economy; tick does nothing until started', () => {
  const sim = new Simulation({ seed: 1 });
  assert.equal(sim.phase, 'briefing');
  assert.equal(sim.budget, 1000); assert.equal(sim.health, 100); assert.equal(sim.target, null);
  assert.equal(sim.tick(1), 0);
  assert.equal(sim.elapsed, 0);
  assert.equal(sim.run('autoScale').reason, 'idle');
  assert.ok(sim.start());
  assert.equal(sim.phase, 'running');
  assert.ok(!sim.start());
});
