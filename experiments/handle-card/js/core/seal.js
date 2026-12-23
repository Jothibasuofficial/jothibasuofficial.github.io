/**
 * Seal: the engraved line-work around a portrait, in the manner of banknotes. The username decides the
 * pattern, so the same person always gets the same seal and different people get different ones. Pure.
 */
JB.module('pg.handleCard.seal', () => {
  const RINGS = 40, POINTS = 220, TAU = Math.PI * 2;
  const memo = new Map();

  /** Repeatable random numbers from a name (FNV-1a into mulberry32). */
  function dice(name) {
    let h = 2166136261;
    for (const c of name.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function traits(name) {
    const roll = dice(name);
    const pick = (list) => list[Math.floor(roll() * list.length)];
    return { petals: pick([5, 6, 7, 8, 9, 10, 12]), inner: pick([11, 13, 14, 16, 17, 19, 21]), twist: pick([-1, 1]) * (0.35 + roll() * 0.5), counter: 0.3 + roll() * 0.8, depth: 0.15 + roll() * 0.07, turn: roll() * TAU };
  }

  /** Closed curves between two radii around (0, 0), from the inside out, as path data. */
  function weave(name, from, to) {
    const key = [name.toLowerCase(), from.toFixed(1), to.toFixed(1)].join();
    if (memo.has(key)) return memo.get(key);
    const s = traits(name), band = to - from, out = [];
    for (let k = 0; k < RINGS; k++) {
      const t = k / (RINGS - 1), swell = Math.sin(Math.PI * t); // calm at both edges, busiest between them
      const r0 = from + band * t, a = band * s.depth * swell, b = a * 0.42;
      let d = '';
      for (let i = 0; i < POINTS; i++) {
        const th = (i / POINTS) * TAU;
        const r = r0 + a * Math.sin(s.petals * th + s.turn + t * s.twist * TAU) + b * Math.sin(s.inner * th - t * s.counter * TAU);
        d += (i ? 'L' : 'M') + (r * Math.cos(th)).toFixed(1) + ' ' + (r * Math.sin(th)).toFixed(1);
      }
      out.push(d + 'Z');
    }
    if (memo.size > 24) memo.clear();
    memo.set(key, out);
    return out;
  }

  /** One mark per step, clockwise with the newest at twelve o'clock: { d, on } around (0, 0). */
  function bezel(steps, from, to) {
    const peak = Math.max(...steps, 1), n = steps.length, marks = [];
    steps.forEach((v, i) => {
      const len = (to - from) * (v ? 0.28 + 0.72 * Math.sqrt(v / peak) : 0.12); // square root keeps quiet days visible
      for (const off of [-0.27, 0, 0.27]) { // three fine lines read as one engraved mark
        const th = ((i + 1 + off) / n) * TAU - Math.PI / 2, c = Math.cos(th), q = Math.sin(th);
        marks.push({ d: 'M' + (from * c).toFixed(1) + ' ' + (from * q).toFixed(1) + 'L' + ((from + len) * c).toFixed(1) + ' ' + ((from + len) * q).toFixed(1), on: v > 0 });
      }
    });
    return marks;
  }

  return { weave, bezel, traits };
});
