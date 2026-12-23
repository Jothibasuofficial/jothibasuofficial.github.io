/** Shapes and words every scene is drawn with. */
JB.module('caseArt.parts.StoryArtPen', () => {
  var ink = { C: '' }; // project accent colour for the scene being built
  var TXT = 'var(--sa-text,var(--text-main))', MUT = 'var(--sa-muted,var(--text-muted))', CARD = 'var(--sa-card,var(--bg-card))', LINE = 'var(--sa-line,var(--border-color))';

  function s(n) { return 'style="animation:sa-s' + n + ' 10s infinite both"'; }

  function g(n, inner) { return '<g ' + s(n) + '>' + inner + '</g>'; }

  function path(d, n, col, w) { return '<path d="' + d + '" pathLength="1" stroke-dasharray="1" fill="none" stroke="' + (col || ink.C) + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round" style="animation:sa-d' + n + ' 10s infinite both"/>'; }

  function box(x, y, w, h, r, fill, stroke) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r == null ? 12 : r) + '" fill="' + (fill || CARD) + '" stroke="' + (stroke || LINE) + '"/>'; }

  function t(x, y, str, size, wt, fill, anchor) { return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 15) + '" font-weight="' + (wt || 500) + '" fill="' + (fill || TXT) + '" text-anchor="' + (anchor || 'start') + '">' + str + '</text>'; }

  function bar(x, y, w, n, fill, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h || 8) + '" rx="4" fill="' + (fill || LINE) + '" style="transform-origin:left center;animation:sa-w' + n + ' 10s infinite both"/>'; }

  function pill(x, y, w, label, fill, color) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="22" rx="11" fill="' + (fill || ink.C) + '"/>' + t(x + w / 2, y + 15.5, label, 12, 700, color || '#fff', 'middle'); }

  function check(cx, cy, col, sc) { var k = sc || 1; return '<path d="M' + (cx - 6 * k) + ' ' + cy + 'l' + (4.5 * k) + ' ' + (5 * k) + 'l' + (8 * k) + ' ' + (-10 * k) + '" fill="none" stroke="' + (col || '#fff') + '" stroke-width="' + (3 * k) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }

  function steps(labels) {
    var w = 170, gap = 14, x0 = (800 - (labels.length * w + (labels.length - 1) * gap)) / 2, out = '';
    labels.forEach(function (l, i) {
      var x = x0 + i * (w + gap), k = i * 25;
      out += '<g style="animation:sa-h' + k + ' 10s infinite both"><rect x="' + x + '" y="396" width="' + w + '" height="34" rx="17" fill="' + CARD + '" stroke="' + LINE + '"/><circle cx="' + (x + 18) + '" cy="413" r="9" fill="' + ink.C + '"/>' + t(x + 18, 417, i + 1, 11, 700, '#fff', 'middle') + t(x + 34, 418, l, 13, 600, TXT) + '</g>';
    });
    return out;
  }

  function scene(body, labels) {
    if (window.matchMedia && matchMedia('(max-width:640px)').matches) {
      return '<svg class="sa" viewBox="0 0 800 388" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' + body + '</svg><ol class="sa-steps" style="--c:' + ink.C + '">' +
        labels.map(function (l, i) { return '<li style="animation:sa-h' + (i * 25) + ' 10s infinite both"><b>' + (i + 1) + '</b>' + l + '</li>'; }).join('') + '</ol>';
    }
    return '<svg class="sa" viewBox="0 0 800 450" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' + body + steps(labels) + '</svg>';
  }

  return { ink, TXT, MUT, CARD, LINE, g, path, box, t, bar, pill, check, scene };
});
