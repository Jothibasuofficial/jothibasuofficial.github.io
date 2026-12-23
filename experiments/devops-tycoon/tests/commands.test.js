/** Unit tests: devops-tycoon, commands. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { running, collect } = require('./support');

test('commands: funds are checked before target, with the original log copy', () => {
  const sim = running();
  const logs = collect(sim, 'log');
  assert.equal(sim.run('autoScale').message, 'ERROR: Select a target node.');
  sim.budget = 50;
  assert.equal(sim.run('autoScale').message, 'INSUFFICIENT FUNDS.');
  assert.deepEqual(logs.map((l) => [l.level, l.text]), [['err', 'ERROR: Select a target node.'], ['warn', 'INSUFFICIENT FUNDS.']]);
  assert.equal(sim.budget, 50);
});

test('commands: Process Enterprise Batch earns $150, queues 300 requests and cools down', () => {
  const sim = running();
  sim.select('us-east');
  const r = sim.run('processJobs');
  assert.ok(r.ok);
  assert.equal(sim.budget, 1150);
  assert.equal(sim.node('us-east').backlog, 300);
  assert.equal(sim.run('processJobs').reason, 'cooldown');
  sim.advance(2.05);
  assert.ok(sim.run('processJobs').ok);
});

test('commands: Auto-Scale is permanent +30%; Edge Caching cuts ingress 40% for 25 s', () => {
  const sim = running();
  sim.select('in-chennai');
  sim.run('autoScale');
  assert.equal(sim.node('in-chennai').capacity, 1300);
  assert.equal(sim.budget, 600);
  sim.advance(0.5);
  const before = sim.node('in-chennai').inflow / sim.node('us-east').inflow;
  sim.run('caching');
  assert.equal(sim.run('caching').reason, 'active');
  sim.advance(0.5);
  const after = sim.node('in-chennai').inflow / sim.node('us-east').inflow;
  assert.ok(Math.abs(before - 2) < 1e-6 && Math.abs(after - 1.2) < 1e-6, before + ' ' + after);
  const effects = collect(sim, 'effect');
  sim.advance(25);
  assert.equal(sim.node('in-chennai').cachedFor, 0);
  assert.deepEqual(effects.map((e) => [e.id, e.on]), [['caching', false]]);
});

test('commands: Flush Buffers sheds the queue, heals degradation and has a 20 s cooldown', () => {
  const sim = running();
  const n = sim.node('in-chennai');
  n.backlog = 400; n.degradation = 0.3;
  sim.select('in-chennai');
  assert.ok(sim.run('flush').ok);
  assert.equal(n.backlog, 0); assert.equal(n.degradation, 0); assert.equal(n.latency, n.region.rtt);
  assert.equal(sim.stats.shed, 400);
  assert.equal(sim.cooldowns.flush, 20);
  assert.equal(sim.run('flush').reason, 'cooldown');
});
