/** Shared by the parts of panels.js. */
JB.module('pg.earthAxis.parts.PanelsKit', () => {
  const posOf = (p, snap) => (p.dynamic ? snap[p.dynamic] : p);

  return { posOf };
});
