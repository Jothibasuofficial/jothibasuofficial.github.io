/** Unit tests: devops-tycoon, advisor. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JB, Simulation, advise, running, Leaderboard } = require('./support');

const memStore = () => {
  const m = new Map();
  return new JB.core.Store('t', { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
};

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
