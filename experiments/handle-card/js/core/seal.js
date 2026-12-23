/**
 * Seal: the engraved line-work around a portrait. Its pattern is chosen, its details come from the username,
 * so the same person always gets the same seal and different people get different ones. Pure.
 * Everything is measured in seal units, 200 from the centre to the rim, around (0, 0).
 */
JB.module('pg.handleCard.seal', (JB) => {
  const O = JB.require('pg.handleCard.options');
  const { patterns } = JB.pg.handleCard;
  const { dice, TAU, polar, line } = patterns.kit;
  const HAIR = 0.95; // width of a line that does not ask for its own
  const memo = new Map();

  function marks(name, id, from, to, density) {
    const key = [name.toLowerCase(), id, from, to].join();
    if (!memo.has(key)) {
      if (memo.size > 48) memo.clear();
      memo.set(key, patterns[O.pattern(id).id](dice(name), from, to, density));
    }
    return memo.get(key);
  }

  /** The seal between two radii: strokes { d, o: opacity, w: width }. */
  const engrave = (name, id, from, to) => marks(name, id, from, to, 1).map((m) => ({ d: m.d, o: m.o, w: m.w || HAIR }));
  /** The same seal with few, bold strokes, for the picker. */
  const preview = (name, id) => marks(name, id, 56, 188, 0.2).map((m) => ({ d: m.d, o: m.o, w: Math.max(5, m.w || 0) }));

  /** One mark per step, clockwise with the newest at twelve o'clock: { d, on }. */
  function bezel(steps, from, to) {
    const peak = Math.max(...steps, 1), n = steps.length, out = [];
    steps.forEach((v, i) => {
      const len = (to - from) * (v ? 0.28 + 0.72 * Math.sqrt(v / peak) : 0.12); // square root keeps quiet days visible
      for (const off of [-0.27, 0, 0.27]) { // three fine lines read as one engraved mark
        const th = ((i + 1 + off) / n) * TAU - Math.PI / 2;
        out.push({ d: line([polar(from, th), polar(from + len, th)]), on: v > 0 });
      }
    });
    return out;
  }

  return { engrave, preview, bezel };
});
