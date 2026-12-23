/** Unit tests: devops-tycoon, queueing. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { running, Simulation, collect } = require('./support');

test('queueing: sustained overload fills the queue, drops the excess, raises latency (Little\'s law) and degrades throughput', () => {
  const sim = running();
  const n = sim.node('in-chennai');
  for (let i = 0; i < 40; i++) sim._serve(n, 2000, 0.05); // 2 s at 2x capacity
  assert.ok(Math.abs(n.backlog - sim.effective(n) * sim.rules.queueSeconds) < 1e-6, 'queue full');
  assert.ok(n.overflow > 900, 'drops the excess');
  assert.ok(Math.abs(n.latency - (n.region.rtt + (n.backlog / sim.effective(n)) * 1000)) < 1e-6);
  assert.ok(n.degradation > 0.03 && n.degradation <= sim.rules.degradeMax);
  assert.equal(n.utilization, 1);
});

test('DR vault absorbs 95% of overflow while active, then ends', () => {
  const a = running({ seed: 5 }); const b = running({ seed: 5 });
  [a, b].forEach((s) => s.nodes.forEach((n) => { if (!n.region.vault) n.capacity = 300; }));
  b.run('routeDharmapuri');
  a.advance(2); b.advance(2);
  assert.ok(a.dropped > 1000);
  assert.ok(b.dropped < a.dropped * 0.1, a.dropped + ' vs ' + b.dropped);
  assert.ok(b.node('in-dharmapuri').inflow > 0);
  b.advance(14);
  assert.equal(b.effects.routeDharmapuri, 0);
  assert.equal(b.node('in-dharmapuri').inflow, 0);
});

test('Predictive Load Balancer routes by headroom / multiplier and evens utilization', () => {
  const sim = running();
  sim.budget = 5000;
  sim.run('aiBalancer');
  sim.advance(1);
  const d = sim.nodes.filter((n) => !n.region.vault).map((n) => n.demand);
  assert.ok(Math.max(...d) - Math.min(...d) < 0.05, d.join());
  sim.advance(40);
  assert.equal(sim.effects.aiBalancer, 0);
});

test('spikes: chaos command targets a node or all regions with a ramped envelope', () => {
  const sim = running();
  sim.nodes.forEach((n) => { n.capacity = 1e6; });
  sim.advance(1);
  const base = sim.node('eu-west').inflow;
  sim.select('eu-west');
  const spikes = collect(sim, 'spike');
  assert.ok(sim.run('spike').ok);
  sim.advance(4);
  assert.ok(sim.node('eu-west').inflow - sim.node('us-east').inflow > 2000);
  assert.equal(sim.run('spike').reason, 'cooldown');
  sim.advance(5);
  assert.equal(sim.spikes.length, 0);
  assert.deepEqual(spikes.map((s) => s.on), [true, false]);
  assert.ok(base > 0);
  assert.equal(Simulation.envelope(0, 8), 0);
  assert.equal(Simulation.envelope(4, 8), 1);
});

test('Flash Crowd schedules its regional spikes', () => {
  const sim = running({ scenario: 'flash' });
  sim.nodes.forEach((n) => { n.capacity = 1e6; });
  sim.advance(21);
  assert.equal(sim.spikes.length, 1);
  assert.equal(sim.spikes[0].region, 'eu-west');
});

test('incidents fire on saturation and recovery, with health alerts by band', () => {
  const sim = running();
  const inc = collect(sim, 'incident'); const logs = collect(sim, 'log');
  sim.advance(30);
  assert.ok(inc.some((e) => e.node === 'in-chennai' && e.on));
  assert.ok(logs.some((l) => /^\[ALERT\] Cluster health below 75%\.$/.test(l.text)));
});

test('pause freezes time; reset restores the scenario with a new seed', () => {
  const sim = running();
  sim.advance(2);
  assert.ok(sim.pause());
  assert.equal(sim.tick(1), 0);
  assert.equal(sim.run('spike').reason, 'paused');
  assert.ok(sim.togglePause());
  sim.reset('sandbox', 99);
  assert.equal(sim.phase, 'briefing'); assert.equal(sim.elapsed, 0); assert.equal(sim.budget, 5000); assert.equal(sim.goal, null);
  assert.throws(() => sim.reset('nope'), RangeError);
});
