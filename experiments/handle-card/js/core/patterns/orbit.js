/** Orbit: a small solar system. Rings with bright arcs, planets with moons, one belt of dust. */
JB.module('pg.handleCard.patterns.orbit', (JB) => {
  const { TAU, pick, polar, line, dot, arc } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const lanes = density < 1 ? 4 : pick(roll, [5, 6, 7]), step = (to - from) / lanes, belt = 1 + Math.floor(roll() * (lanes - 2)), marks = [];
    for (let k = 0; k < lanes; k++) {
      const r = from + step * (k + 0.5), turn = roll() * TAU;
      if (k === belt) {
        const dust = Math.round(r * 3 * density);
        for (const w of [1.1, 1.8, 2.8]) marks.push({ d: Array.from({ length: Math.round(dust / w) }, () => dot(r + (roll() + roll() - 1) * step * 0.44, roll() * TAU)).join(''), o: 0.9, w });
        continue;
      }
      marks.push({ d: arc(r, 0, TAU), o: 0.5 });
      const sweep = (1.1 + roll() * 2) * pick(roll, [-1, 1]), size = step * (0.42 + roll() * 0.42);
      for (let i = 0; i < 5; i++) marks.push({ d: arc(r, turn, sweep * (1 - i * 0.18)), o: 0.34, w: 1.2 + i * 0.6 }); // the trail fades behind the planet
      marks.push({ d: dot(r, turn), o: 1, w: size });
      if (density === 1 && roll() < 0.7) { // a halo, and a moon on it
        const cx = r * Math.cos(turn), cy = r * Math.sin(turn), h = size * 0.5 + 4, m = roll() * TAU;
        const around = (th) => (cx + h * Math.cos(th)).toFixed(1) + ' ' + (cy + h * Math.sin(th)).toFixed(1);
        marks.push({ d: line(Array.from({ length: 25 }, (_, i) => around((i / 24) * TAU))), o: 0.75, w: 0.9 }, { d: 'M' + around(m) + 'h.01', o: 1, w: 3.4 });
      }
      if (k % 2) { // a scale, like the ring of an instrument
        const ticks = Math.round(90 * density), tick = (_, i) => line([polar(r - 2.2, (i / ticks) * TAU), polar(r + 2.2, (i / ticks) * TAU)]);
        marks.push({ d: Array.from({ length: ticks }, tick).join(''), o: 0.45, w: 0.8 });
      }
    }
    return marks;
  };
});
