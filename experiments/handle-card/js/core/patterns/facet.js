/** Facet: a cut gem seen from above. Each face is shaded with parallel lines, closer together and brighter where the light falls. */
JB.module('pg.handleCard.patterns.facet', (JB) => {
  const { TAU, pick, xy, line } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const sides = density < 1 ? 7 : pick(roll, [7, 8, 9, 10, 11, 12]), turn = roll() * TAU, light = roll() * TAU, spin = 0.3 + roll() * 0.4;
    const inner = from / Math.cos(Math.PI / sides), cuts = density < 1 ? [0, 1] : [0, 0.24 + roll() * 0.12, 0.62 + roll() * 0.12, 1];
    const corner = (ring, i) => { const r = inner + (to - inner) * cuts[ring], th = turn + ((i + ring * spin) / sides) * TAU; return [r * Math.cos(th), r * Math.sin(th)]; };
    const between = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], put = (p) => xy(p[0], p[1]);
    const marks = [];
    let edges = '';
    /** Lines parallel to the side a-b, from there to the corner c. */
    function face(a, b, c) {
      const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, tall = Math.hypot((a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]);
      const glow = Math.min(1, Math.max(0, 0.45 + 0.3 * Math.cos(Math.atan2(y, x) * 2 - light) + (roll() - 0.5) * 1.1)), n = Math.max(3, Math.round((tall / (5 - glow * 3)) * (density < 1 ? 0.2 : 1)));
      let d = '';
      for (let i = 1; i < n; i++) d += line([put(between(a, c, i / n)), put(between(b, c, i / n))]);
      marks.push({ d, o: 0.22 + glow * 0.78, w: 0.7 + glow * 0.55 });
      edges += line([put(a), put(b), put(c)]) + 'Z';
    }
    for (let ring = 0; ring < cuts.length - 1; ring++) for (let i = 0; i < sides; i++) {
      face(corner(ring, i), corner(ring, i + 1), corner(ring + 1, i));
      face(corner(ring + 1, i), corner(ring + 1, i + 1), corner(ring, i + 1));
    }
    return marks.concat({ d: edges, o: 0.95, w: 1.3 });
  };
});
