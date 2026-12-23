/** Sunflower: seeds a golden angle apart, swelling and shrinking in waves. */
JB.module('pg.handleCard.patterns.sunflower', (JB) => {
  const { TAU, pick, dot } = JB.require('pg.handleCard.patterns.kit');
  const GOLDEN = Math.PI * (3 - Math.sqrt(5)), SIZES = 8;

  return (roll, from, to, density) => {
    const petals = pick(roll, [3, 4, 5, 6, 7, 8]), twist = pick(roll, [-1, 1]) * (1.5 + roll() * 3.5), beat = roll() * TAU, turn = roll() * TAU;
    const n = Math.round(780 * density), big = density < 1 ? 13 : 6.4, sizes = Array.from({ length: SIZES }, () => '');
    for (let i = 0; i < n; i++) {
      const share = (i + 0.5) / n, r = Math.sqrt((from + big / 2) ** 2 + ((to - big / 2) ** 2 - (from + big / 2) ** 2) * share), th = i * GOLDEN + turn;
      const wave = 0.5 + 0.5 * Math.sin(petals * th + ((r - from) / (to - from)) * twist + beat);
      sizes[Math.min(SIZES - 1, Math.floor(wave * SIZES))] += dot(r, th);
    }
    return sizes.map((d, i) => ({ d, o: 0.45 + (0.55 * i) / (SIZES - 1), w: big * (0.2 + (0.8 * i) / (SIZES - 1)) })).filter((m) => m.d);
  };
});
