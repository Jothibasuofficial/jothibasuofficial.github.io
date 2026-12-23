/** Strings: straight threads from each pin on the rim to the pin some multiple further round. The curves are an illusion. */
JB.module('pg.handleCard.patterns.strings', (JB) => {
  const { TAU, pick, xy, line } = JB.require('pg.handleCard.patterns.kit');

  /** The parts of a thread outside the portrait. */
  function thread(a, b, to, from) {
    const p = [to * Math.cos(a), to * Math.sin(a)], q = [to * Math.cos(b), to * Math.sin(b)], half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    if (half < 1) return '';
    const near = Math.sqrt(Math.max(0, to * to - half * half)), at = (t) => xy(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
    if (near >= from) return line([at(0), at(1)]);
    const gap = Math.sqrt(from * from - near * near) / (half * 2);
    return line([at(0), at(0.5 - gap)]) + line([at(0.5 + gap), at(1)]);
  }

  return (roll, from, to, density) => {
    const times = pick(roll, [4, 5, 6, 7, 8, 9, 10, 11, 13]), turn = roll() * TAU, pins = (times - 1) * Math.round((density < 1 ? 60 : 300) / (times - 1));
    const marks = Array.from({ length: 6 }, () => ({ d: '', o: 0, w: 0.8 })); // threads share a path by brightness
    for (let i = 0; i < pins; i++) {
      const a = (i / pins) * TAU, m = marks[Math.floor((i * 6 * (times - 1)) / pins) % 6];
      m.d += thread(a + turn, a * times + turn, to, from);
    }
    return marks.filter((m) => m.d).map((m, i) => ({ ...m, o: 0.45 + 0.5 * Math.sin((Math.PI * (i + 0.5)) / 6) }));
  };
});
