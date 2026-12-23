/** Circuit: copper tracks that run outwards, step aside at an angle, never cross, and end in a pad. */
JB.module('pg.handleCard.patterns.circuit', (JB) => {
  const { TAU, pick, polar, line, dot } = JB.require('pg.handleCard.patterns.kit');

  return (roll, from, to, density) => {
    const rows = density < 1 ? 5 : 15, cols = density < 1 ? 22 : 96, taken = new Set(), step = (to - from - 8) / (rows - 1);
    const spot = (r, c) => [from + 4 + r * step, (c / cols) * TAU], id = (r, c) => r + ':' + ((c % cols) + cols) % cols, free = (r, c) => r < rows && !taken.has(id(r, c));
    const tracks = [];
    const lean = Array.from({ length: 12 }, () => pick(roll, [-1, 1, 1, -1])); // neighbours step aside together
    const starts = [];
    for (let c = 0; c < cols; c++) starts.push([0, c]);
    for (let r = 1; r < rows - 2; r++) for (let c = 0; c < cols; c++) starts.push([r, c]);
    for (const [r0, c0] of starts) {
      if (!free(r0, c0) || (r0 && roll() < 0.3)) continue;
      const track = [[r0, c0]], life = 3 + Math.floor(roll() * rows * 1.5);
      let r = r0, c = c0;
      taken.add(id(r, c));
      while (track.length < life && r < rows - 1) {
        const side = lean[Math.floor((((c % cols) + cols) % cols) * 12 / cols)], aside = side && (r + 3) % 6 < 3 && free(r + 1, c + side) && !(taken.has(id(r, c + side)) && taken.has(id(r + 1, c)));
        if (aside) c += side; else if (!free(r + 1, c)) break;
        r++; taken.add(id(r, c)); track.push([r, c]);
      }
      if (track.length > 1) tracks.push(track); else taken.delete(id(r0, c0));
    }
    const tones = [0.55, 0.75, 0.95].map((o) => ({ d: '', o, w: 1.5 })), pads = { d: '', o: 1, w: density < 1 ? 13 : 4.8 };
    tracks.forEach((t) => { tones[Math.floor(roll() * 3)].d += line(t.map(([r, c]) => polar(...spot(r, c)))); pads.d += dot(...spot(...t[t.length - 1])); if (t[0][0]) pads.d += dot(...spot(...t[0])); });
    return tones.concat(pads).filter((m) => m.d);
  };
});
