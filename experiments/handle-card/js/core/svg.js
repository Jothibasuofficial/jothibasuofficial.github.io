/** Paints a scene as an SVG string for the page. Profile text is always escaped. */
JB.module('pg.handleCard.svg', (JB) => {
  const { esc } = JB.require('dom');
  const n = (v) => +v.toFixed(2);
  const stops = (list) => list.map(([at, c]) => '<stop offset="' + n(at) + '" stop-color="' + c + '"/>').join('');

  /** @param {{ label: string, picture?: string, texture?: string }} o  picture and texture are data addresses */
  return function toSVG(scene, o) {
    const defs = new Map(); // gradient markup -> id, so equal gradients are written once
    const ink = (c) => {
      if (typeof c === 'string') return c;
      const [x1, y1, x2, y2] = c.line.map(n), key = ' gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(c.stops);
      if (!defs.has(key)) defs.set(key, 'hc-g' + defs.size);
      return 'url(#' + defs.get(key) + ')';
    };
    const at = (s) => (s.x || s.y || s.scale !== 1 ? ' transform="translate(' + n(s.x) + ' ' + n(s.y) + ')' + (s.scale === 1 ? '' : ' scale(' + +s.scale.toFixed(4) + ')') + '"' : '');
    const role = (s) => (s.role ? ' class="hc-' + s.role + '"' : '');

    const paint = {
      rect: (s) => '<rect x="' + n(s.x) + '" y="' + n(s.y) + '" width="' + n(s.w) + '" height="' + n(s.h) + '" rx="' + n(s.r) + '" fill="' + ink(s.fill) + '"/>',
      path: (s) => '<path' + role(s) + (s.role === 'weave' ? ' pathLength="1"' : '') + ' d="' + s.d + '"' + at(s) + (s.stroke ? ' fill="none" stroke="' + ink(s.stroke) + '" stroke-width="' + n(s.width) + '" stroke-linecap="round" opacity="' + n(s.opacity) + '"' : ' fill="' + ink(s.fill) + '"') + '/>',
      text: (s) => '<text' + role(s) + ' x="' + n(s.x) + '" y="' + n(s.y) + '" font-size="' + n(s.size) + '" font-weight="' + s.weight + '" fill="' + ink(s.fill) + '"' +
        (s.anchor && s.anchor !== 'start' ? ' text-anchor="' + s.anchor + '"' : '') + (s.track ? ' letter-spacing="' + n(s.track * s.size) + '"' : '') + '>' + esc(s.text) + '</text>',
      avatar: (s) => {
        const c = ' cx="' + n(s.x) + '" cy="' + n(s.y) + '" r="' + n(s.r) + '"';
        return '<circle' + c + ' fill="' + s.fill + '"/>' + (o.picture
          ? '<clipPath id="hc-face"><circle' + c + '/></clipPath><image href="' + esc(o.picture) + '" x="' + n(s.x - s.r) + '" y="' + n(s.y - s.r) + '" width="' + n(s.r * 2) + '" height="' + n(s.r * 2) + '" clip-path="url(#hc-face)" preserveAspectRatio="xMidYMid slice"/>'
          : '<text x="' + n(s.x) + '" y="' + n(s.y + s.r * 0.36) + '" font-size="' + n(s.r) + '" font-weight="700" text-anchor="middle" fill="' + s.ink + '">' + esc(s.letter) + '</text>');
      },
    };

    const full = 'width="' + scene.w + '" height="' + scene.h + '"';
    const body = scene.nodes.map((s) => paint[s.type](s)).join('');
    const base = ink({ line: [0, 0, scene.w, scene.h], stops: scene.base.map((c, i) => [i / (scene.base.length - 1), c]) });
    return '<svg viewBox="0 0 ' + scene.w + ' ' + scene.h + '" role="img" aria-label="' + esc(o.label) + '" xmlns="http://www.w3.org/2000/svg"><defs>' +
      [...defs].map(([markup, id]) => '<linearGradient id="' + id + '"' + markup + '</linearGradient>').join('') +
      scene.lights.map((l, i) => '<radialGradient id="hc-l' + i + '" gradientUnits="userSpaceOnUse" cx="' + n(l.x) + '" cy="' + n(l.y) + '" r="' + n(l.r) + '">' + stops([[0, l.inner], [0.5, l.mid], [1, l.outer]]) + '</radialGradient>').join('') +
      (o.texture ? '<pattern id="hc-grain" patternUnits="userSpaceOnUse" width="256" height="256"><image href="' + esc(o.texture) + '" width="256" height="256"/></pattern>' : '') + '</defs>' +
      '<rect ' + full + ' fill="' + base + '"/>' + scene.lights.map((l, i) => '<rect ' + full + ' fill="url(#hc-l' + i + ')"/>').join('') +
      (o.texture ? '<rect ' + full + ' fill="url(#hc-grain)"/>' : '') + body + '</svg>';
  };
});
