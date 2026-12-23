/** Banknote: closed waves woven through each other, calm at both edges and busiest between them. */
JB.module('pg.handleCard.patterns.banknote', (JB) => {
  const { TAU, pick, polar, line } = JB.require('pg.handleCard.patterns.kit');
  const POINTS = 220;

  return (roll, from, to, density) => {
    const petals = pick(roll, [5, 6, 7, 8, 9, 10, 12]), inner = pick(roll, [11, 13, 14, 16, 17, 19, 21]);
    const twist = pick(roll, [-1, 1]) * (0.35 + roll() * 0.5), counter = 0.3 + roll() * 0.8, depth = 0.15 + roll() * 0.07, turn = roll() * TAU;
    const rings = Math.max(8, Math.round(40 * density)), band = to - from;
    return Array.from({ length: rings }, (_, k) => {
      const t = k / (rings - 1), a = band * depth * Math.sin(Math.PI * t), b = a * 0.42;
      const points = Array.from({ length: POINTS }, (__, i) => {
        const th = (i / POINTS) * TAU;
        return polar(from + band * t + a * Math.sin(petals * th + turn + t * twist * TAU) + b * Math.sin(inner * th - t * counter * TAU), th);
      });
      return { d: line(points) + 'Z', o: 0.42 + 0.5 * Math.abs(Math.sin(k * 0.55)) };
    });
  };
});
