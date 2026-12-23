/** Knot: one endless ribbon wound around the portrait, passing over and under itself. */
JB.module('pg.handleCard.patterns.knot', (JB) => {
  const { TAU, pick, polar, line } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const [laps, waves] = density < 1 ? [2, 7] : pick(roll, [[3, 7], [3, 8], [3, 10], [3, 11], [4, 9], [4, 11], [4, 13], [5, 11], [5, 12], [5, 13]]), turn = roll() * TAU;
    const half = density < 1 ? 13 : 30 / laps + 1.5, lines = density < 1 ? 3 : Math.round(half * 0.85), mid = (from + to) / 2, reach = (to - from) / 2 - half, steps = laps * 420;
    const phase = (th) => (waves * th) / laps, middle = (th) => mid + reach * Math.cos(phase(th));
    /** Is the ribbon at `th`, `r` under another lap? */
    function under(th, r) {
      const height = Math.sin(phase(th));
      for (let lap = 1; lap < laps; lap++) {
        const other = th + lap * TAU, slope = (reach * waves * Math.sin(phase(other))) / laps / r;
        if (Math.sin(phase(other)) > height && Math.abs(middle(other) - r) < (half + 2.6) * Math.hypot(1, slope)) return true;
      }
      return false;
    }
    return Array.from({ length: lines }, (_, k) => {
      const off = -half + (2 * half * k) / (lines - 1), edge = k === 0 || k === lines - 1;
      const runs = [[]];
      for (let i = 0; i <= steps; i++) {
        const th = (i / steps) * laps * TAU, slope = (-reach * waves * Math.sin(phase(th))) / laps / middle(th), k2 = Math.hypot(1, slope);
        const r = middle(th) + off / k2, at = th - (off * slope) / k2 / middle(th); // offset at right angles to the ribbon
        if (under(at, r)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(polar(r, at + turn));
      }
      return { d: runs.filter((p) => p.length > 1).map(line).join(''), o: edge ? 1 : 0.35 + 0.45 * Math.sin((Math.PI * k) / (lines - 1)), w: edge ? 1.6 : 0.8 };
    });
  };
});
