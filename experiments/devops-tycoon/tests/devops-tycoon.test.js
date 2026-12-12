/** Unit tests for devops-tycoon data/ + core/. Run: node --test devops-tycoon/tests/ (from experiments/) */
const test = require('node:test');
const assert = require('node:assert/strict');
const JB = require('../../tests/helpers/jb');
['data/regions', 'data/commands', 'data/scenarios', 'core/format', 'core/simulation', 'core/advisor', 'core/leaderboard'].forEach((f) => require('../js/' + f + '.js'));

const NS = JB.pg.devopsTycoon;
const { Simulation, Leaderboard, advise, format: F } = NS;

const memStore = () => {
  const m = new Map();
  return new JB.core.Store('t', { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
};
const running = (opts) => { const s = new Simulation(Object.assign({ seed: 7 }, opts)); s.start(); return s; };
const collect = (sim, type) => { const out = []; sim.on(type, (e) => out.push(e)); return out; };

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

/* ---------------------------------------------------------------- advisor */
test('advisor: silent when idle, recommends scaling the worst dropping node, then the vault when health is low', () => {
  const sim = new Simulation({ seed: 7 });
  assert.equal(advise(sim), null);
  sim.start();
  sim.advance(3);
  const n = sim.node('in-chennai');
  n.overflow = 900; n.dropping = true;
  let a = advise(sim);
  assert.equal(a.command, 'autoScale'); assert.equal(a.node, 'in-chennai'); assert.match(a.text, /IN-Chennai is dropping 900 req\/s/);
  sim.dropped = 900; sim.health = 30;
  a = advise(sim);
  assert.equal(a.command, 'routeDharmapuri'); assert.equal(a.tone, 'err');
});

test('advisor: following its advice beats Peak Surge on several seeds', () => {
  [1, 2, 3].forEach((seed) => {
    const sim = running({ seed });
    while (sim.phase === 'running') {
      const a = advise(sim);
      if (a && a.command) { if (a.node) sim.target = a.node; sim.run(a.command); }
      sim.advance(0.5);
    }
    assert.equal(sim.phase, 'won', 'seed ' + seed + ' lost at ' + sim.uptime);
  });
});

/* ---------------------------------------------------------------- leaderboard */
test('leaderboard: keeps the top 5 by uptime and reports rank', () => {
  const b = new Leaderboard(memStore());
  assert.equal(b.best(), null);
  [30, 90, 10, 120, 60].forEach((u) => b.add({ uptime: u, won: u >= 120, date: 'd' }));
  assert.deepEqual(b.all().map((e) => e.uptime), [120, 90, 60, 30, 10]);
  assert.equal(b.add({ uptime: 5, date: 'd' }), -1);
  assert.equal(b.add({ uptime: 100, date: 'd' }), 1);
  assert.equal(b.all().length, 5);
  assert.equal(b.best().uptime, 120);
  assert.throws(() => b.add({ uptime: -1 }), TypeError);
  b.clear();
  assert.equal(b.all().length, 0);
});

test('leaderboard: migrates the original devops-tycoon-scores key once', () => {
  const legacy = memStore(); legacy.ns = '';
  legacy.set(Leaderboard.LEGACY_KEY, [{ uptime: 45, date: '1/1/2025' }, { uptime: 120, date: '2/1/2025' }]);
  const b = new Leaderboard(memStore(), { legacy });
  assert.deepEqual(b.all().map((e) => [e.uptime, e.won, e.scenario]), [[120, true, 'surge'], [45, false, 'surge']]);
  assert.equal(legacy.get(Leaderboard.LEGACY_KEY, null), null);
});
