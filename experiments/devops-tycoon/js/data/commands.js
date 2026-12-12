/**
 * Commands: every action the operator can run. The engine reads the numbers,
 * the command deck renders the copy, the shortcuts come from `key`.
 *
 *   cost        credits spent (0 = free)
 *   cooldown    seconds before the command can run again
 *   duration    seconds an effect stays active (caching, vault routing, balancer)
 *   needsTarget true when a node must be selected first
 *   tone        token used for the icon tile: success | accent | warning | accent-2 | info | danger
 *   log         [tag, level] used for the operations log line
 *   lesson      one-sentence explanation logged the first time the command runs
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.commands', function () {
    const list = [
      {
        id: 'processJobs', group: 'revenue', label: 'Process Enterprise Batch', desc: 'Generate credits (+ load)', icon: 'fa-coins', tone: 'success', key: 'b',
        cost: 0, reward: 150, load: 300, cooldown: 2, needsTarget: true,
        lesson: 'Batch jobs share the same servers as live traffic: revenue now, queue pressure on the target node.',
      },
      {
        id: 'autoScale', group: 'infra', label: 'Auto-Scaling Node', desc: 'Permanent capacity +30%', icon: 'fa-maximize', tone: 'accent', key: 'a',
        cost: 400, factor: 1.3, cooldown: 0, needsTarget: true,
        lesson: 'Horizontal scale-out adds replicas behind the regional load balancer, raising the throughput ceiling for good.',
      },
      {
        id: 'caching', group: 'infra', label: 'Edge Caching Layer', desc: 'Cut node ingress 40% for 25s', icon: 'fa-bolt', tone: 'success', key: 'c',
        cost: 250, reduction: 0.4, duration: 25, cooldown: 0, needsTarget: true,
        lesson: 'A CDN or edge cache answers repeat requests itself, so cache hits never reach the origin servers.',
      },
      {
        id: 'flush', group: 'infra', label: 'Flush Buffers', desc: 'Purge queue + heal node (20s cd)', icon: 'fa-wind', tone: 'warning', key: 'f',
        cost: 100, cooldown: 20, needsTarget: true,
        lesson: 'Load shedding: dropping a stale queue and recycling degraded workers breaks an overload feedback loop (a metastable failure).',
      },
      {
        id: 'routeDharmapuri', group: 'infra', label: 'Dharmapuri DR Vault', desc: 'Global overflow sink (15s)', icon: 'fa-shield-halved', tone: 'accent-2', key: 'v',
        cost: 600, duration: 15, share: 0.95, cooldown: 0, needsTarget: false,
        lesson: 'Failover routing: requests a saturated region would drop are spilled to a standby site with spare capacity.',
      },
      {
        id: 'aiBalancer', group: 'infra', label: 'Predictive Load Balancer', desc: 'Auto-route to max headroom (40s)', icon: 'fa-brain', tone: 'info', key: 'l',
        cost: 800, duration: 40, cooldown: 0, needsTarget: false,
        lesson: 'Weighted least-load routing sends each region traffic in proportion to its free headroom instead of an even round-robin split.',
      },
      {
        id: 'spike', group: 'chaos', label: 'Inject Traffic Spike', desc: '+2,500 req/s · 8s · target or global', icon: 'fa-arrow-trend-up', tone: 'danger', key: 's',
        cost: 0, amount: 2500, duration: 8, cooldown: 12, needsTarget: false,
        lesson: 'Chaos engineering: rehearse a flash crowd on purpose so the real one is not the first time you see it.',
      },
    ];
    const groups = [
      { id: 'revenue', label: 'Revenue operations', icon: 'fa-sack-dollar' },
      { id: 'infra', label: 'Infrastructure command', icon: 'fa-screwdriver-wrench' },
      { id: 'chaos', label: 'Chaos engineering', icon: 'fa-flask' },
    ];
    const byId = {};
    list.forEach((c) => { byId[c.id] = Object.freeze(c); });
    return Object.freeze({ list: list.map((c) => byId[c.id]), byId: Object.freeze(byId), groups: Object.freeze(groups) });
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
