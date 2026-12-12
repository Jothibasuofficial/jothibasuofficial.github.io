/**
 * DWDM burst planner: decides which light pulses cross the fiber while a frame is
 * on the wire. Pure and seeded, so a given seed always produces the same pattern.
 *
 * Model (mirrors the original effect): N bursts interleaved across C wavelength
 * channels; each burst is a train of 6-10 pulses on its own lane in the fibre core,
 * pulses are either standard (MTU 1500) or jumbo frames (MTU 9000, longer + brighter),
 * spaced by a serialization delay and travelling at a slightly varied propagation speed.
 *
 *   plan({ seed: 160 }) -> [{ channel, lane, delay, duration, jumbo }]
 *     lane     0..1   vertical position inside the core
 *     delay    ms     start offset (at 1× speed)
 *     duration ms     time to cross the link (at 1× speed)
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.osiModel.dwdm', function (JB) {
    const { rng } = JB.require('math');
    const DEFAULTS = { seed: 1, bursts: 8, channels: 4, minTrain: 6, maxTrain: 10, burstGap: 70, serialization: 22, baseDuration: 380, jitter: 50, jumboRatio: 0.3 };

    function plan(opts) {
      const o = Object.assign({}, DEFAULTS, opts);
      const r = rng(o.seed);
      const out = [];
      for (let b = 0; b < o.bursts; b++) {
        const channel = b % o.channels;
        const lane = ((b * 3.7) % 22) / 22;
        const train = o.minTrain + Math.floor(r() * (o.maxTrain - o.minTrain + 1));
        for (let p = 0; p < train; p++) {
          out.push({
            channel,
            lane,
            delay: Math.round(b * o.burstGap + p * o.serialization),
            duration: Math.round(o.baseDuration + r() * o.jitter),
            jumbo: r() < o.jumboRatio,
          });
        }
      }
      return out;
    }

    /** Time (ms at 1×) until the last pulse leaves the link. */
    const span = (pulses) => pulses.reduce((m, p) => Math.max(m, p.delay + p.duration), 0);

    return { plan, span, DEFAULTS };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
