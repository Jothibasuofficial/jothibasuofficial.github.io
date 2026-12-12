/**
 * Advisor: a pure, rule-based "SRE advisor" that reads a Simulation and returns
 * the single most useful next move, or null when everything is nominal.
 * (The original page shipped an "SRE Advisor Recommendation" panel that was never
 * wired up; this is that feature, implemented and unit-tested.)
 *
 *   advise(sim) -> { id, tone: 'info' | 'warn' | 'err', text, command? } | null
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.advise', function () {
    const fmt = (v) => Math.round(v).toLocaleString('en-US');
    const keyOf = (sim, id) => sim.commands.byId[id].key.toUpperCase();

    function ready(sim, id) { return !sim.check(id) || (sim.check(id).reason === 'target'); }

    function advise(sim) {
      if (!sim || sim.phase !== 'running') return null;
      const active = sim.nodes.filter((n) => !n.region.vault);
      const C = sim.commands.byId;

      // 1. Health is burning: stop the bleeding first.
      if (sim.dropped > sim.rules.dropThreshold && sim.health < 45 && ready(sim, 'routeDharmapuri')) {
        return { id: 'vault', tone: 'err', command: 'routeDharmapuri', text: 'Health at ' + Math.round(sim.health) + '% and ' + fmt(sim.dropped) + ' req/s dropping. Route overflow to the Dharmapuri DR Vault (' + keyOf(sim, 'routeDharmapuri') + ').' };
      }

      // 2. A node is dropping: fix the worst one.
      const worst = active.filter((n) => n.overflow > 1).sort((a, b) => b.overflow - a.overflow)[0];
      if (worst) {
        const name = worst.region.short;
        if (worst.degradation > 0.15 && ready(sim, 'flush')) {
          return { id: 'flush-' + worst.id, tone: 'warn', command: 'flush', node: worst.id, text: name + ' has lost ' + Math.round(worst.degradation * 100) + '% throughput to sustained overload. Target it and Flush Buffers (' + keyOf(sim, 'flush') + ') to recycle workers.' };
        }
        if (sim.budget >= C.autoScale.cost) {
          return { id: 'scale-' + worst.id, tone: 'warn', command: 'autoScale', node: worst.id, text: name + ' is dropping ' + fmt(worst.overflow) + ' req/s. Target it and Auto-Scale (' + keyOf(sim, 'autoScale') + ') for +30% capacity.' };
        }
        if (worst.cachedFor <= 0 && sim.budget >= C.caching.cost) {
          return { id: 'cache-' + worst.id, tone: 'warn', command: 'caching', node: worst.id, text: name + ' is dropping ' + fmt(worst.overflow) + ' req/s. Edge Caching (' + keyOf(sim, 'caching') + ') absorbs 40% of its ingress for 25s.' };
        }
      }

      // 3. Uneven load: a weighted balancer helps when one region is hot and another idle.
      const demands = active.map((n) => n.demand);
      const hi = Math.max.apply(null, demands);
      const lo = Math.min.apply(null, demands);
      if (hi > 0.95 && hi - lo > 0.45 && sim.effects.aiBalancer <= 0 && sim.budget >= C.aiBalancer.cost) {
        const hot = active[demands.indexOf(hi)].region.short;
        const cool = active[demands.indexOf(lo)].region.short;
        return { id: 'balance', tone: 'info', command: 'aiBalancer', text: 'Load is uneven: ' + hot + ' at ' + Math.round(hi * 100) + '% vs ' + cool + ' at ' + Math.round(lo * 100) + '%. The Predictive Load Balancer (' + keyOf(sim, 'aiBalancer') + ') routes by headroom.' };
      }

      // 4. Queueing delay: Little's law in action.
      const slow = active.filter((n) => n.latency - n.region.rtt > 200).sort((a, b) => b.latency - a.latency)[0];
      if (slow) {
        return { id: 'queue-' + slow.id, tone: 'info', node: slow.id, text: slow.region.short + ' queue adds ' + fmt(slow.latency - slow.region.rtt) + ' ms of wait (queue length / service rate). More capacity or less ingress shortens it.' };
      }

      // 5. Broke and calm: earn.
      if (sim.budget < C.caching.cost && !sim.cooldowns.processJobs) {
        const roomy = active.slice().sort((a, b) => a.demand - b.demand)[0];
        return { id: 'earn', tone: 'info', command: 'processJobs', node: roomy.id, text: 'Credits are low. ' + roomy.region.short + ' has the most headroom: target it and Process Enterprise Batch (' + keyOf(sim, 'processJobs') + ').' };
      }

      // 6. Traffic is climbing toward capacity: provision ahead of the crest.
      if (sim.load > 0.85 && sim.budget >= C.autoScale.cost) {
        return { id: 'provision', tone: 'info', command: 'autoScale', text: 'Increasing traffic detected: global load at ' + Math.round(sim.load * 100) + '%. Consider provisioning capacity now.' };
      }
      return null;
    }

    return advise;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
