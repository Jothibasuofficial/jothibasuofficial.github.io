/** Contour: the height lines of an invented landscape, every fourth one heavier, as on a hiking map. */
JB.module('pg.handleCard.patterns.contour', (JB) => {
  const { TAU, polar, line } = JB.require('pg.handleCard.patterns.kit');

  /** Heights on a round grid: a few long waves in random directions. */
  function landscape(roll, from, to, rows, cols) {
    const waves = Array.from({ length: 5 }, (_, i) => { const dir = roll() * TAU, k = TAU / (210 + roll() * 130) * (i < 3 ? 1 : 1.9); return [Math.cos(dir) * k, Math.sin(dir) * k, roll() * TAU, i < 3 ? 1 : 0.4]; });
    return Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols }, (__, i) => {
      const r = from + ((to - from) * j) / rows, x = r * Math.cos((i / cols) * TAU), y = r * Math.sin((i / cols) * TAU);
      return waves.reduce((s, [a, b, p, w]) => s + w * Math.sin(a * x + b * y + p), 0);
    }));
  }

  /** Marching squares at one height. Every crossed grid edge is a knot, linked to the next knot on its line. */
  function level(grid, h, at) {
    const cols = grid[0].length, links = new Map(), spot = new Map();
    const knot = (id, r, c, u, v) => { spot.set(id, at(r + u, c + v)); if (!links.has(id)) links.set(id, []); return id; };
    const share = (a, b) => (h - a) / (b - a);
    for (let r = 0; r < grid.length - 1; r++) for (let c = 0; c < cols; c++) {
      const e = (c + 1) % cols, q = [grid[r][c], grid[r][e], grid[r + 1][e], grid[r + 1][c]], over = q.map((v) => v > h), cut = [];
      if (over[0] !== over[1]) cut.push(knot(2 * (r * cols + c), r, c, 0, share(q[0], q[1])));
      if (over[1] !== over[2]) cut.push(knot(2 * (r * cols + e) + 1, r, c + 1, share(q[1], q[2]), 0));
      if (over[3] !== over[2]) cut.push(knot(2 * ((r + 1) * cols + c), r + 1, c, 0, share(q[3], q[2])));
      if (over[0] !== over[3]) cut.push(knot(2 * (r * cols + c) + 1, r, c, share(q[0], q[3]), 0));
      for (let i = 0; i < cut.length; i += 2) { links.get(cut[i]).push(cut[i + 1]); links.get(cut[i + 1]).push(cut[i]); }
    }
    const lines = [], seen = new Set();
    const follow = (start) => {
      const path = [];
      for (let id = start; id !== undefined; id = links.get(id).find((x) => !seen.has(x))) { seen.add(id); path.push(spot.get(id)); }
      const closed = path.length > 2 && links.get(start).length === 2;
      if (path.length > 2) lines.push(line(path) + (closed ? 'Z' : ''));
    };
    for (const [id, next] of links) if (next.length === 1 && !seen.has(id)) follow(id); // lines that end at an edge first
    for (const id of links.keys()) if (!seen.has(id)) follow(id);
    return lines.join('');
  }

  return (roll, from, to, density) => {
    const rows = density < 1 ? 14 : 30, cols = density < 1 ? 80 : 180, grid = landscape(roll, from, to, rows, cols);
    const all = grid.flat(), low = Math.min(...all), high = Math.max(...all), levels = Math.max(5, Math.round(30 * density));
    const at = (r, c) => polar(from + ((to - from) * r) / rows, (c / cols) * TAU);
    return Array.from({ length: levels }, (_, i) => {
      const main = i % 4 === 1;
      return { d: level(grid, low + ((high - low) * (i + 0.6)) / levels, at), o: main ? 1 : 0.62, w: main ? 2 : 1 };
    }).filter((m) => m.d);
  };
});
