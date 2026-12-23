/**
 * Shared by the patterns: repeatable random numbers and path data. Lengths are in seal units, 200 to the rim.
 * A pattern is a function (roll, from, to, density) that returns strokes { d, o: opacity, w: width }:
 *   roll      random numbers that are always the same for the same username
 *   from, to  the radii to stay between
 *   density   1 on the card, less for the small preview
 */
JB.module('pg.handleCard.patterns.kit', () => {
  const TAU = Math.PI * 2;

  /** Repeatable random numbers from a name (FNV-1a into mulberry32). */
  function dice(name) {
    let h = 2166136261;
    for (const c of name.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (roll, list) => list[Math.floor(roll() * list.length)];

  const xy = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
  const polar = (r, th) => xy(r * Math.cos(th), r * Math.sin(th));
  const line = (points) => 'M' + points.join('L');
  /** A round dot: a stroke of no length, as wide as the dot. */
  const dot = (r, th) => 'M' + polar(r, th) + 'h.01';
  function arc(r, from, sweep) {
    const steps = Math.max(2, Math.ceil(Math.abs(sweep) / 0.05));
    return line(Array.from({ length: steps + 1 }, (_, i) => polar(r, from + (sweep * i) / steps)));
  }

  return { TAU, dice, pick, xy, polar, line, dot, arc };
});
