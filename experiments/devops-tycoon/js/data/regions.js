/**
 * Regions: the four edge clusters of the simulated network.
 * Single source of truth for capacities and per-region behaviour; the engine,
 * the node cards and the advisor all read from here.
 *
 *   capacity    requests per second one cluster can serve at 100% CPU
 *   multiplier  regional demand factor applied to the cluster's share of global traffic
 *               (Chennai sees a 2x regional peak; the vault only replays deduplicated overflow)
 *   recovery    how fast the cluster drains its queue and heals from overload (1 = baseline)
 *   rtt         round-trip time to the region in milliseconds, before any queueing delay
 *   vault       true for the disaster-recovery sink: it takes no regular traffic
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.regions', function () {
    return Object.freeze([
      Object.freeze({ id: 'us-east', name: 'US-East (Virginia)', short: 'US-East', role: 'Primary edge', capacity: 1500, multiplier: 1, recovery: 1, rtt: 22, vault: false }),
      Object.freeze({ id: 'eu-west', name: 'EU-West (Frankfurt)', short: 'EU-West', role: 'Primary edge', capacity: 1200, multiplier: 1, recovery: 1, rtt: 28, vault: false }),
      Object.freeze({ id: 'in-chennai', name: 'IN-Chennai (Edge Hub)', short: 'IN-Chennai', role: 'Edge hub, 2x regional peak', capacity: 1000, multiplier: 2, recovery: 1.5, rtt: 34, vault: false }),
      Object.freeze({ id: 'in-dharmapuri', name: 'IN-Dharmapuri (DR Vault)', short: 'IN-Dharmapuri', role: 'Disaster-recovery sink', capacity: 4000, multiplier: 0.5, recovery: 1, rtt: 41, vault: true }),
    ]);
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
