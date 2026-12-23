/** Shapes and words every capability is drawn with. */
JB.module('caseArt.parts.CaseArtPen', () => {
  var C = 'var(--pc)', K = 'var(--pk)', TXT = 'var(--text-main)', MUT = 'var(--text-muted)', LINE = 'var(--border-color)', BG = 'var(--bg-main)';
  var OK = '#12b886', WARN = '#f59f00', BAD = '#f0476a';
  var tint = function (c, n) { return 'color-mix(in srgb,' + c + ' ' + (n || 14) + '%,var(--bg-main))'; };
  var e = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };

  // primitives
  function a(cls, d, inner, style) { return '<g class="' + cls + '" style="--d:' + d + 's' + (style ? ';' + style : '') + '">' + inner + '</g>'; }

  function r(x, y, w, h, rx, fill, stroke, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + (fill || BG) + '"' + (stroke ? ' stroke="' + stroke + '"' : '') + ' ' + (extra || '') + '/>'; }

  function card(x, y, w, h, rx) { return '<g class="sh">' + r(x, y, w, h, rx || 14, BG, LINE) + '</g>'; }

  function t(x, y, s, size, wt, fill, anchor) { return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 14) + '" font-weight="' + (wt || 700) + '" fill="' + (fill || TXT) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + e(s) + '</text>'; }

  function sk(x, y, w, fill, h) { return r(x, y, w, h || 7, (h || 7) / 2, fill || LINE); }

  function dot(x, y, rad, fill, extra) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="' + fill + '" ' + (extra || '') + '/>'; }

  function ln(d, col, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + (col || C) + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '/>'; }

  function draw(d, delay, dur, col, w) { return '<path class="draw" pathLength="1" style="--d:' + delay + 's;--t:' + dur + 's" d="' + d + '" fill="none" stroke="' + (col || C) + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }

  function tick(x, y, d, col, rad) { rad = rad || 11; var k = rad / 11; return a('pop', d, dot(x, y, rad, col || OK) + ln('M' + (x - 4.5 * k) + ' ' + (y + .3) + 'l' + 3.2 * k + ' ' + 3.4 * k + ' ' + 5.8 * k + ' ' + -6.6 * k, '#fff', 2.3 * k)); }

  function face(x, y, rad, col, d) { return a('pop', d, dot(x, y, rad, tint(col || C, 22)) + dot(x, y - rad * .22, rad * .32, col || C) + '<path d="M' + (x - rad * .56) + ' ' + (y + rad * .62) + 'c0-' + rad * .72 + ' ' + rad * 1.12 + '-' + rad * .72 + ' ' + rad * 1.12 + ' 0" fill="' + (col || C) + '"/>'); }

  function pill(x, y, w, s, col, d) { return a('pop', d, r(x, y, w, 24, 12, tint(col, 18)) + dot(x + 13, y + 12, 4, col) + t(x + 23, y + 16.5, s, 13, 700)); }

  function doc(x, y, w, h, d, cls) { return a(cls || 'up', d, '<g class="sh"><path d="M' + (x + 10) + ' ' + y + 'h' + (w - 32) + 'l22 22v' + (h - 32) + 'a10 10 0 0 1-10 10h-' + (w - 20) + 'a10 10 0 0 1-10-10v-' + (h - 20) + 'a10 10 0 0 1 10-10z" fill="' + BG + '" stroke="' + LINE + '"/></g><path d="M' + (x + w - 22) + ' ' + y + 'v12a10 10 0 0 0 10 10h12" fill="none" stroke="' + LINE + '"/>'); }

  function bell(x, y, d) { return a('pop', d, dot(x, y, 17, C) + '<path d="M' + (x - 7) + ' ' + (y + 4) + 'c3-3 1-11 7-11s4 8 7 11z" fill="' + K + '"/>' + dot(x, y + 7, 2.2, K)); }
  var split = function (s, def) { return (s || def).split(','); };

  return { C, K, TXT, MUT, LINE, BG, OK, WARN, BAD, tint, a, r, card, t, sk, dot, ln, draw, tick, face, pill, doc, bell, split };
});
