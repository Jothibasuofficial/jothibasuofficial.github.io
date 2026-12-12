/**
 * Scenarios + simulation rules. `rules` are the defaults; a scenario may
 * override any of them in its own `rules` object.
 *
 * Traffic model (requests per second arriving from users worldwide):
 *   base + growth * t + amplitude * sin(omega * t) + noise * random()   + scheduled spikes
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.devopsTycoon.scenarios', function () {
    const rules = Object.freeze({
      step: 0.05,            // fixed simulation step (s): the engine is frame-rate independent
      startBudget: 1000,     // cloud credits at boot
      incomePerSec: 20,      // passive revenue while the system is up
      dropThreshold: 500,    // dropped req/s above which cluster health burns
      healthDecay: 4.8,      // health points lost per second while over the threshold
      healthRegen: 1.2,      // health points regained per second otherwise
      queueSeconds: 0.5,     // each node buffers this many seconds of its capacity
      degradeRate: 0.02,     // throughput lost per second of sustained overload...
      degradeMax: 0.4,       // ...up to this fraction (retry storms, GC pressure, pool exhaustion)
      healRate: 0.01,        // throughput regained per second once the node has headroom
      calmSeconds: 1.5,      // a node must stop dropping this long before it counts as recovered
      sampleEvery: 0.25,     // chart sample interval (s)
      historySize: 120,      // chart window = historySize * sampleEvery = 30 s
      sparkSize: 40,         // per-node sparkline samples
    });

    const surgeHints = [
      { id: 'h1', at: 5, text: "SRE: We need capital. Target a node and 'Process Enterprise Batch' to earn $150 credits." },
      { id: 'h2', at: 12, text: "SPIKE ALERT: Target IN-Chennai and 'Auto-Scale' immediately. Its 2x peak will crush us otherwise." },
      { id: 'h3', at: 32, text: "PEAK CREST: Traffic hitting critical mass. Engage the 'Predictive AI Balancer' to save EU-West and US-East." },
      { id: 'h4', at: 60, text: "MID-GAME STABILITY: Good work. Keep generating revenue. If health drops below 90%, use 'Flush Buffers' on your red nodes." },
      { id: 'h5', at: 100, text: "FINAL STRETCH: 20 seconds to system stability. Don't let the matrix collapse now!" },
    ];

    const list = [
      {
        id: 'surge', name: 'Peak Surge', icon: 'fa-wave-square', goal: 120,
        blurb: 'The original campaign: a rising sine-wave surge for 120 s, with HQ calling the plays.',
        traffic: { base: 2000, growth: 10, amplitude: 1200, omega: 1.2, noise: 500 },
        hints: surgeHints, spikes: [], rules: {},
      },
      {
        id: 'flash', name: 'Flash Crowd', icon: 'fa-bolt-lightning', goal: 120,
        blurb: 'Steadier baseline, but four scheduled flash crowds hit specific regions. Pre-scale before they land.',
        traffic: { base: 2100, growth: 6, amplitude: 500, omega: 0.6, noise: 300 },
        hints: [
          { id: 'f1', at: 3, text: 'HQ: Marketing has four launches scheduled. Flash crowds arrive in seconds; capacity takes money. Bank credits early.' },
          { id: 'f2', at: 16, text: 'HQ: Frankfurt product launch in 4 seconds. Pre-scale or cache EU-West now.' },
          { id: 'f3', at: 70, text: "HQ: The cricket final starts soon. IN-Chennai's 2x regional peak will double whatever it is sent." },
        ],
        spikes: [
          { at: 20, duration: 10, amount: 2200, region: 'eu-west', label: 'Product launch in Frankfurt' },
          { at: 45, duration: 10, amount: 3000, region: null, label: 'Global push notification' },
          { at: 75, duration: 14, amount: 1400, region: 'in-chennai', label: 'Cricket final streaming in Chennai' },
          { at: 100, duration: 8, amount: 3500, region: null, label: 'Viral post, every region' },
        ],
        rules: {},
      },
      {
        id: 'sandbox', name: 'Sandbox', icon: 'fa-infinity', goal: null,
        blurb: 'No clock and a bigger budget. Inject spikes, try every command, and watch how queues and drops respond.',
        traffic: { base: 2000, growth: 0, amplitude: 1200, omega: 1.2, noise: 500 },
        hints: [], spikes: [], rules: { startBudget: 5000 },
      },
    ];
    return Object.freeze({ rules, list: Object.freeze(list), byId: (id) => list.find((s) => s.id === id) || null });
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
