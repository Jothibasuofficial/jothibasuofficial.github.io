// Shapes the logo is drawn with: a turned tile, and one pair of butterfly wings (they open and close with p.beat).
// Each only adds to the current path, so all of one colour are filled at once.
function tilePath(c, x, y, a, w, h) { const cx = Math.cos(a), sx = Math.sin(a), ax = cx * w, ay = sx * w, bx = -sx * h, by = cx * h; c.moveTo(x - ax - bx, y - ay - by); c.lineTo(x + ax - bx, y + ay - by); c.lineTo(x + ax + bx, y + ay + by); c.lineTo(x - ax + bx, y - ay + by); c.closePath(); }
function wingPath(c, p, span, lower) {
  const k = span * p.big * p.m, open = .28 + .72 * Math.abs(Math.cos(p.beat)), cs = Math.cos(p.dir), sn = Math.sin(p.dir);
  const X = (x, y) => p.fx + (x * open * cs - y * sn) * k, Y = (x, y) => p.fy + (x * open * sn + y * cs) * k;
  for (const q of [-1, 1]) {
    c.moveTo(X(0, 0), Y(0, 0));
    if (lower) { c.bezierCurveTo(X(q * .9, .05), Y(q * .9, .05), X(q * .95, .85), Y(q * .95, .85), X(q * .42, .85), Y(q * .42, .85)); c.quadraticCurveTo(X(q * .12, .6), Y(q * .12, .6), X(0, .1), Y(0, .1)); }
    else { c.bezierCurveTo(X(q * .25, -.8), Y(q * .25, -.8), X(q * 1.15, -1.15), Y(q * 1.15, -1.15), X(q * 1.15, -.5), Y(q * 1.15, -.5)); c.bezierCurveTo(X(q * 1.1, .05), Y(q * 1.1, .05), X(q * .4, .2), Y(q * .4, .2), X(0, 0), Y(0, 0)); }
  }
}
