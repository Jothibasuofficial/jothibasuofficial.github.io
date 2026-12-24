/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- experiments/shared/js/core/namespace.js ---- */
/**
 * JB namespace + tiny module registry.
 *
 * Why not ES modules? Playgrounds must also open from file:// (double-click),
 * where browsers block module scripts. Classic scripts + one global namespace
 * keep that working while still giving every file an explicit, testable API.
 *
 *   JB.module('motion.Reveal', function (JB) { ...; return Reveal; });
 *   JB.require('motion.Reveal')     // -> Reveal (throws if not loaded)
 *
 * Unit tests run the very same files in Node (see tools/lib/load.cjs).
 */
(function (root) {
  'use strict';
  var JB = root.JB || (root.JB = {});
  if (JB.module) return;

  JB.version = '2.0.0';

  function walk(path, create) {
    var parts = path.split('.'), node = JB;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!node[parts[i]]) { if (!create) return { parent: null, key: null }; node[parts[i]] = {}; }
      node = node[parts[i]];
    }
    return { parent: node, key: parts[parts.length - 1] };
  }

  /** Register a module once; later registrations of the same name are ignored (idempotent loading). */
  JB.module = function (name, factory) {
    var at = walk(name, true);
    if (at.parent[at.key] === undefined) at.parent[at.key] = factory(JB);
    return at.parent[at.key];
  };

  /** Fetch a registered module or fail loudly with the missing dependency name. */
  JB.require = function (name) {
    var at = walk(name, false);
    var v = at.parent ? at.parent[at.key] : undefined;
    if (v === undefined) throw new Error('[JB] Missing module "' + name + '". Check the order in bundle.json.');
    return v;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* ---- assets/js/story-art/pen.js ---- */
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

/* ---- assets/js/story-art/motion.js ---- */
/** Keyframes of the scenes. */
JB.module('caseArt.parts.StoryArtMotion', () => {
  /** One set of keyframes serves every scene. */
  function addMotionStyles() {
    var css = '';
    for (var n = 0; n <= 80; n += 2) {
      css += '@keyframes sa-s' + n + '{0%,' + n + '%{opacity:0;transform:translateY(10px)}' + (n + 6) + '%{opacity:1;transform:none}91%{opacity:1;transform:none}96%,100%{opacity:0;transform:translateY(-4px)}}';
      css += '@keyframes sa-d' + n + '{0%,' + n + '%{stroke-dashoffset:1;opacity:1}' + (n + 14) + '%{stroke-dashoffset:0}91%{stroke-dashoffset:0;opacity:1}96%,100%{stroke-dashoffset:0;opacity:0}}';
      css += '@keyframes sa-w' + n + '{0%,' + n + '%{transform:scaleX(0);opacity:1}' + (n + 8) + '%{transform:scaleX(1)}91%{transform:scaleX(1);opacity:1}96%,100%{transform:scaleX(1);opacity:0}}';
    }
    [0, 25, 50, 75].forEach(function (k) {
      css += '@keyframes sa-h' + k + '{0%,' + k + '%{opacity:.38}' + (k + 3) + '%,' + (k + 22) + '%{opacity:1}' + (k + 25) + '%,100%{opacity:.38}}';
    });
    css += '@keyframes sa-pulse{0%{transform:scale(1);opacity:.5}100%{transform:scale(1.9);opacity:0}}' +
      '@keyframes sa-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}' +
      '@keyframes sa-blink{0%,100%{opacity:1}50%{opacity:.25}}' +
      '.sa-steps{list-style:none;margin:0;padding:.1rem .9rem 1rem;display:grid;grid-template-columns:1fr 1fr;gap:.45rem}.sa-steps li{display:flex;align-items:center;gap:.5rem;font:600 .78rem/1.2 Inter,ui-sans-serif,system-ui,sans-serif;color:var(--sa-text,var(--text-main));background:var(--sa-card,var(--bg-card));border:1px solid var(--sa-line,var(--border-color));border-radius:999px;padding:.4rem .7rem .4rem .45rem}.sa-steps b{flex:none;width:1.35rem;height:1.35rem;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font-size:.66rem}.sa{width:100%;height:100%;display:block}.sa *{transform-box:fill-box}.sa text{font-family:Inter,ui-sans-serif,system-ui,sans-serif}' +
      '.sa .pulse{transform-origin:center;animation:sa-pulse 2.2s ease-out infinite}.sa .float{animation:sa-float 4s ease-in-out infinite}.sa .blink{animation:sa-blink 1.2s ease-in-out infinite}' +
      '@media (prefers-reduced-motion:reduce){.sa *{animation:none!important}}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }

  return { addMotionStyles };
});

/* ---- assets/js/story-art/scenes-products.js ---- */
/** Scenes: products. */
JB.module('caseArt.parts.StoryArtScenesProducts', (JB) => {
  const { ink, TXT, MUT, CARD, LINE, g, path, box, t, pill, check, scene, bar } = JB.require('caseArt.parts.StoryArtPen');

  return {
    smartaudit: function () {
      var src = [['Excel', '#1D6F42'], ['CSV', '#64748b'], ['QuickBooks', '#2CA01C'], ['Xero', '#13B5EA']], o = '';
      src.forEach(function (a, i) {
        var y = 36 + i * 70;
        o += g(i * 3, box(30, y, 170, 50, 12) + '<circle cx="56" cy="' + (y + 25) + '" r="10" fill="' + a[1] + '"/>' + t(78, y + 30, a[0], 15, 600));
        o += path('M200 ' + (y + 25) + 'C280 ' + (y + 25) + ' 300 175 352 175', 10 + i * 2, a[1], 2.5);
      });
      o += g(16, '<circle class="pulse" cx="390" cy="175" r="34" fill="' + ink.C + '"/><circle cx="390" cy="175" r="34" fill="' + ink.C + '"/>' + check(390, 176, '#fff', 1.4)) + g(18, t(390, 232, 'Smart AI', 14, 700, TXT, 'middle'));
      o += g(20, box(470, 36, 300, 270, 16) + t(490, 66, 'Trial balance', 16, 700) + t(750, 66, 'Mapped', 12, 600, MUT, 'end'));
      var rows = [['Computer software', 'Intangibles'], ['Freehold land', 'PPE'], ['Motor vehicles', 'PPE'], ['Trade receivables', 'Current assets'], ['Net (loss) / profit', 'Retained earnings']];
      rows.forEach(function (r, i) {
        var y = 92 + i * 38;
        o += g(26 + i * 6, '<line x1="490" x2="750" y1="' + (y - 8) + '" y2="' + (y - 8) + '" stroke="' + LINE + '"/>' + t(490, y + 14, r[0], 14, 500) + pill(640, y - 2, 78, r[1].length > 9 ? r[1].split(' ')[0] : r[1], 'color-mix(in srgb,' + ink.C + ' 18%,transparent)', ink.C) + '<rect x="724" y="' + (y - 2) + '" width="26" height="22" rx="11" fill="' + ink.C + '"/>' + t(737, y + 13.5, 'AI', 11, 700, '#fff', 'middle'));
      });
      o += g(60, box(470, 322, 300, 54, 14, 'color-mix(in srgb,' + ink.C + ' 12%,' + CARD + ')', ink.C) + '<path d="M500 336l14 5v10c0 9-6 15-14 18-8-3-14-9-14-18v-10z" fill="' + ink.C + '"/>' + check(500, 350, '#fff', .8) + t(526, 345, 'Locked &amp; archived file', 14, 700) + t(526, 363, 'ISO 27001 · signed off', 12, 500, MUT));
      return scene(o, ['Import', 'Map with AI', 'Review', 'Sign off']);
    },
    compliancebox: function () {
      var OK = '#0ACF97', WARN = '#FFB020', BAD = '#F4496D', tint = 'color-mix(in srgb,' + ink.C + ' 12%,' + CARD + ')', o = '';
      // 1. who is the client?
      o += g(0, box(30, 40, 200, 262, 16) + t(50, 72, 'Client', 15, 700) + '<circle cx="74" cy="116" r="24" fill="' + tint + '"/><circle cx="74" cy="109" r="9" fill="' + ink.C + '"/><path d="M58 131c0-18 32-18 32 0" fill="' + ink.C + '"/>' + t(110, 112, 'Jothibasu', 15, 700) + t(110, 131, 'Director', 12, 500, MUT));
      ['Identity', 'Address', 'Owners'].forEach(function (l, i) { o += g(6 + i * 4, '<circle cx="62" cy="' + (176 + i * 40) + '" r="11" fill="' + OK + '"/>' + check(62, 177 + i * 40, '#fff', .65) + t(84, 181 + i * 40, l, 14, 600)); });
      o += path('M230 170C252 170 252 170 272 170', 20, ink.C, 2.5);
      // 2. screen against the lists
      o += g(24, box(274, 40, 236, 262, 16) + t(294, 72, 'Screening', 15, 700) + '<g class="float"><circle cx="478" cy="66" r="10" fill="none" stroke="' + ink.C + '" stroke-width="3"/><path d="M485 73l8 8" stroke="' + ink.C + '" stroke-width="3" stroke-linecap="round"/></g>');
      [['PEPs', 'Clear', OK], ['Sanctions', 'Clear', OK], ['Watchlists', 'Clear', OK], ['Adverse media', '1 match', WARN]].forEach(function (r, i) {
        var y = 92 + i * 38;
        o += g(28 + i * 4, '<line x1="294" x2="490" y1="' + y + '" y2="' + y + '" stroke="' + LINE + '"/>' + t(294, y + 25, r[0], 14, 600) + '<rect x="412" y="' + (y + 8) + '" width="78" height="23" rx="11.5" fill="' + r[2] + '" fill-opacity=".2"/><circle cx="425" cy="' + (y + 19.5) + '" r="4" fill="' + r[2] + '"/>' + t(435, y + 24, r[1], 12, 700));
      });
      o += g(44, '<rect x="294" y="252" width="196" height="32" rx="9" fill="' + tint + '"/>' + check(312, 268, ink.C, .7) + t(328, 273, 'Match reviewed, cleared', 13, 700));
      o += path('M510 170C532 170 532 170 552 170', 46, ink.C, 2.5);
      // 3. how risky?
      o += g(50, box(554, 40, 216, 262, 16) + t(574, 72, 'Risk', 15, 700) + '<g fill="none" stroke-width="15"><path d="M610 158A52 52 0 0 1 634 114" stroke="' + OK + '"/><path d="M641 110A52 52 0 0 1 683 110" stroke="' + WARN + '"/><path d="M690 114A52 52 0 0 1 714 158" stroke="' + BAD + '"/></g>');
      o += g(56, '<path d="M662 158L640 124" stroke="' + TXT + '" stroke-width="5" stroke-linecap="round"/><circle cx="662" cy="158" r="7" fill="' + TXT + '"/>' + t(662, 188, 'Low', 18, 800, TXT, 'middle'));
      ['Customer', 'Geography', 'Industry'].forEach(function (l, i) { o += g(60 + i * 2, t(574, 218 + i * 28, l, 12, 600, MUT) + '<rect x="650" y="' + (210 + i * 28) + '" width="100" height="8" rx="4" fill="' + LINE + '"/>') + bar(650, 210 + i * 28, [32, 54, 24][i], 62 + i * 2, [OK, WARN, OK][i]); });
      // 4. keep watching
      o += g(72, box(30, 322, 740, 56, 14, tint, ink.C) + '<path d="M58 334l14 5v10c0 9-6 15-14 18-8-3-14-9-14-18v-10z" fill="' + ink.C + '"/>' + check(58, 349, '#fff', .8) + t(86, 346, 'Ongoing monitoring', 14, 700) + t(86, 364, 'Signed off · still being watched', 12, 500, MUT));
      o += path('M330 350H384L394 334 408 366 420 344 426 350H478L488 334 502 366 514 344 520 350H566', 74, ink.C, 2.5);
      o += g(80, '<circle class="blink" cx="594" cy="350" r="6" fill="' + WARN + '"/>' + t(608, 355, 'ID expires in 30 days', 13, 700));
      return scene(o, ['Identify', 'Screen', 'Assess risk', 'Monitor']);
    },
  };
});

/* ---- assets/js/story-art/scenes-health.js ---- */
/** Scenes: health and events. */
JB.module('caseArt.parts.StoryArtScenesHealth', (JB) => {
  const { ink, TXT, MUT, CARD, LINE, g, path, box, t, pill, check, scene, bar } = JB.require('caseArt.parts.StoryArtPen');

  return {
    'glukoin-web': function () {
      var o = g(0, box(40, 56, 150, 210, 14) + t(58, 88, 'Lab report', 14, 700) + bar(58, 104, 110, 2) + bar(58, 124, 80, 4) + bar(58, 144, 100, 6) + bar(58, 164, 70, 8) + bar(58, 184, 110, 10) + pill(58, 220, 72, 'HbA1c', ink.C));
      o += path('M190 160C215 160 215 160 238 160', 12, ink.C, 2.5);
      o += g(14, box(240, 56, 340, 210, 16) + t(262, 88, 'Glucose · 7 days', 15, 700) + t(560, 88, 'mg/dL', 12, 600, MUT, 'end') + '<rect x="262" y="140" width="296" height="46" rx="6" fill="#30D158" opacity=".16"/>' + t(266, 134, 'target range', 11, 600, '#30D158'));
      o += path('M262 220C292 190 312 128 342 150S392 224 422 168 472 104 502 150 540 176 558 126', 24, ink.C, 3.5);
      [[342, 150], [422, 168], [502, 150], [558, 126]].forEach(function (p, i) { o += g(44 + i * 3, '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="' + CARD + '" stroke="' + ink.C + '" stroke-width="3"/>'); });
      o += path('M580 160C610 160 610 110 636 100M580 160C610 160 610 160 636 160M580 160C610 160 610 210 636 220', 52, ink.C, 2.5);
      [[100, 'Priya', '#FF9F0A'], [160, 'Thilo', '#BF5AF2'], [220, 'Lia', '#64D2FF']].forEach(function (a, i) {
        o += g(56 + i * 6, '<circle cx="664" cy="' + a[0] + '" r="24" fill="' + a[2] + '"/>' + t(664, a[0] + 6, a[1].charAt(0), 18, 700, '#fff', 'middle') + t(698, a[0] + 5, a[1], 14, 600));
      });
      o += g(74, box(240, 290, 340, 66, 14, 'color-mix(in srgb,' + ink.C + ' 10%,' + CARD + ')', ink.C) + t(262, 318, 'Every record in one place', 15, 700) + t(262, 340, 'Visual reports · live lab status · secure sharing', 13, 500, MUT));
      return scene(o, ['Upload reports', 'See the trend', 'Share with family', 'Stay on track']);
    },
    'glukoin-mobile': function () {
      var o = box(310, 18, 180, 350, 30, CARD, LINE) + '<rect x="388" y="28" width="24" height="6" rx="3" fill="' + LINE + '"/>';
      o += g(0, t(400, 76, 'Today', 14, 700, MUT, 'middle') + t(400, 126, '112', 46, 800, TXT, 'middle') + t(400, 148, 'mg/dL · in range', 13, 600, '#30D158', 'middle'));
      o += path('M330 250C350 230 360 196 378 214S404 256 424 208 452 188 470 228', 14, ink.C, 4);
      o += g(30, '<circle cx="470" cy="228" r="7" fill="' + ink.C + '"/>');
      o += g(34, box(330, 286, 140, 54, 12, 'color-mix(in srgb,' + ink.C + ' 14%,' + CARD + ')', 'transparent') + t(346, 310, 'Report ready', 13, 700) + t(346, 328, 'HbA1c · 6.4%', 12, 500, MUT));
      var n = [[40, 90, 'Lab report ready', 'Uploaded to your account', 24], [500, 150, 'Time for your pill', 'Night dose · 8:00 PM', 44], [40, 230, 'Gokul viewed your report', 'Shared securely', 62], [500, 290, 'Ragu left a note', 'Review in app', 76]];
      n.forEach(function (a) {
        var l = a[0] < 300;
        o += g(a[4], '<g class="float">' + box(a[0], a[1], 250, 62, 14) + '<circle cx="' + (a[0] + 28) + '" cy="' + (a[1] + 31) + '" r="14" fill="' + ink.C + '"/>' + check(a[0] + 28, a[1] + 32, '#fff', .75) + t(a[0] + 52, a[1] + 28, a[2], 14, 700) + t(a[0] + 52, a[1] + 47, a[3], 12, 500, MUT) + '</g>');
        o += '<path d="M' + (l ? a[0] + 250 : a[0]) + ' ' + (a[1] + 31) + 'L' + (l ? 310 : 490) + ' ' + (a[1] + 31 < 190 ? 150 : 250) + '" stroke="' + LINE + '" stroke-dasharray="4 5" style="animation:sa-s' + a[4] + ' 10s infinite both"/>';
      });
      return scene(o, ['Log readings', 'See trends', 'Get reminders', 'Share care']);
    },
    glims: function () {
      var X = [110, 300, 500, 690], o = '';
      o += '<line x1="140" x2="660" y1="180" y2="180" stroke="' + LINE + '" stroke-width="3" stroke-dasharray="6 8"/>';
      o += path('M140 180H660', 6, ink.C, 3);
      o += g(0, '<rect x="90" y="120" width="40" height="110" rx="14" fill="' + CARD + '" stroke="' + LINE + '" stroke-width="2"/><rect x="96" y="170" width="28" height="54" rx="10" fill="#FF375F"><animate attributeName="y" values="214;170;170" keyTimes="0;.3;1" dur="10s" repeatCount="indefinite"/><animate attributeName="height" values="10;54;54" keyTimes="0;.3;1" dur="10s" repeatCount="indefinite"/></rect>' + t(110, 258, 'Sample', 14, 700, TXT, 'middle'));
      o += g(20, box(240, 118, 120, 112, 16) + '<circle class="blink" cx="262" cy="140" r="5" fill="#30D158"/>' + bar(276, 136, 62, 24, ink.C) + bar(256, 168, 90, 28, LINE) + bar(256, 188, 70, 32, LINE) + t(300, 258, 'Analyser', 14, 700, TXT, 'middle'));
      o += g(44, box(440, 112, 120, 124, 14) + [0, 1, 2].map(function (i) { return t(456, 140 + i * 30, ['Glucose', 'Urea', 'WBC'][i], 12, 600, MUT) + t(544, 140 + i * 30, ['5.4', '18', '6.1'][i], 13, 700, TXT, 'end') + '<circle cx="548" cy="' + (136 + i * 30) + '" r="0"/>'; }).join('') + t(500, 258, 'Results', 14, 700, TXT, 'middle'));
      o += g(66, box(640, 104, 100, 130, 14) + bar(656, 124, 68, 70, ink.C, 10) + bar(656, 146, 56, 72) + bar(656, 164, 64, 74) + '<circle cx="690" cy="206" r="16" fill="#30D158"/>' + check(690, 207, '#fff', .9) + t(690, 258, 'Report', 14, 700, TXT, 'middle'));
      o += '<circle r="9" fill="' + ink.C + '"><animateMotion dur="10s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.62;1" calcMode="linear" path="M140 180H660"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.04;.6;.64;1" dur="10s" repeatCount="indefinite"/></circle>';
      o += g(70, t(400, 330, 'Orders · samples · results · billing, tracked end to end', 15, 600, MUT, 'middle'));
      return scene(o, ['Collect', 'Analyse', 'Validate', 'Report']);
    },
  };
});

/* ---- assets/js/story-art/scenes-education.js ---- */
/** Scenes: education. */
JB.module('caseArt.parts.StoryArtScenesEducation', (JB) => {
  const { ink, TXT, MUT, CARD, LINE, g, path, box, t, bar, pill, check, scene } = JB.require('caseArt.parts.StoryArtPen');

  return {
    'course-tracker': function () {
      var tint = 'color-mix(in srgb,' + ink.C + ' 12%,' + CARD + ')', BLUE = '#2B5FD9', OK = '#30D158', o = '';
      // 1. pick a course
      o += box(40, 24, 188, 346, 28, CARD, LINE) + '<rect x="118" y="36" width="32" height="6" rx="3" fill="' + LINE + '"/>' + g(0, t(60, 76, 'What do you want', 15, 800) + t(60, 96, 'to learn today?', 15, 800));
      [['Fundamentals', 1], ['Core Java', 0], ['Patterns', 0]].forEach(function (c, i) {
        var y = 114 + i * 80;
        o += g(4 + i * 4, box(58, y, 152, 68, 14, c[1] ? ink.C : CARD, c[1] ? ink.C : LINE) + t(74, y + 28, c[0], 14, 700, c[1] ? '#fff' : TXT) + '<rect x="74" y="' + (y + 42) + '" width="120" height="7" rx="3.500" fill="' + (c[1] ? '#fff' : LINE) + '" opacity="' + (c[1] ? .35 : 1) + '"/>') + bar(74, y + 42, [84, 56, 30][i], 10 + i * 4, c[1] ? '#fff' : BLUE, 7);
      });
      o += path('M210 148C246 148 246 172 280 172', 20, ink.C, 2.5);
      // 2. learn it module by module
      o += g(22, box(282, 44, 226, 306, 18) + t(302, 78, 'Course details', 16, 800) + pill(302, 92, 92, '15 modules', 'color-mix(in srgb,' + BLUE + ' 16%,transparent)', BLUE));
      [['Datatypes', '8 topics'], ['Input / Output', '2 topics'], ['Variables', '4 topics']].forEach(function (m, i) {
        var y = 134 + i * 68;
        o += g(26 + i * 6, (i ? '<line x1="302" x2="488" y1="' + (y - 4) + '" y2="' + (y - 4) + '" stroke="' + LINE + '"/>' : '') + t(302, y + 32, '0' + (i + 1), 20, 800, MUT) + t(346, y + 25, m[0], 14, 700) + t(346, y + 44, m[1], 12, 500, MUT) + '<circle cx="474" cy="' + (y + 28) + '" r="11" fill="' + OK + '"/>' + check(474, y + 29, '#fff', .65));
      });
      // 3. share it
      o += path('M508 120C536 120 536 92 562 92', 46, ink.C, 2.5) + g(48, '<g class="float">' + box(564, 48, 206, 88, 16, tint, ink.C) + '<circle cx="596" cy="80" r="15" fill="' + ink.C + '"/>' + check(596, 81, '#fff', .8) + t(622, 78, 'Progress shared', 14, 700) + t(622, 96, 'Fundamentals', 12, 500, MUT) + '</g>') + bar(584, 114, 128, 54, ink.C, 7);
      // 4. partners follow along
      o += path('M508 270C536 270 536 258 562 258', 62, BLUE, 2.5) + g(64, box(564, 166, 206, 204, 16) + t(584, 196, 'Partner view', 14, 700) + t(750, 196, 'B2B', 11, 700, BLUE, 'end'));
      [['Priya', 116, '#FF9F0A'], ['Thilo', 88, '#5E5CE6'], ['Lia', 62, OK]].forEach(function (s, i) {
        var y = 230 + i * 46;
        o += g(68 + i * 4, '<circle cx="598" cy="' + y + '" r="14" fill="' + s[2] + '"/>' + t(598, y + 5, s[0].charAt(0), 13, 700, '#fff', 'middle') + t(622, y - 2, s[0], 13, 600) + '<rect x="622" y="' + (y + 6) + '" width="128" height="7" rx="3.500" fill="' + LINE + '"/>') + bar(622, y + 6, s[1], 70 + i * 4, BLUE, 7);
      });
      return scene(o, ['Pick a course', 'Learn', 'Share progress', 'Partners follow']);
    },
  };
});

/* ---- assets/js/story-art/scenes-platforms.js ---- */
/** Scenes: platforms and websites. */
JB.module('caseArt.parts.StoryArtScenesPlatforms', (JB) => {
  const { ink, TXT, MUT, CARD, LINE, g, path, box, t, pill, check, scene, bar } = JB.require('caseArt.parts.StoryArtPen');

  return {
    '121event': function () {
      var o = g(0, box(60, 70, 200, 250, 24) + '<rect x="144" y="82" width="32" height="6" rx="3" fill="' + LINE + '"/>' + t(160, 124, 'Tech Summit', 16, 800, TXT, 'middle') + t(160, 144, 'Day pass · Hall A', 12, 500, MUT, 'middle') + pill(110, 262, 100, 'Book ticket', ink.C));
      o += g(14, '<rect x="110" y="160" width="100" height="90" rx="8" fill="#fff"/>' + [0, 1, 2, 3, 4, 5, 6].map(function (r) { return [0, 1, 2, 3, 4, 5, 6].map(function (c) { return ((r * 7 + c * 3 + r * c) % 3 === 0 || (r < 2 && c < 2)) ? '<rect x="' + (118 + c * 12) + '" y="' + (166 + r * 11.5) + '" width="9" height="9" fill="#111"/>' : ''; }).join(''); }).join('') + '<rect x="110" y="160" width="100" height="3" fill="' + ink.C + '"><animate attributeName="y" values="160;245;160" dur="3s" repeatCount="indefinite"/></rect>');
      o += path('M270 190C320 190 330 190 370 190', 26, ink.C, 2.5);
      o += g(30, box(380, 70, 190, 250, 18) + t(398, 102, 'Check-in', 15, 700) + t(552, 102, '128 / 150', 12, 700, ink.C, 'end'));
      var ppl = ['Gokul', 'Priya', 'Ragu', 'Thilo'];
      ppl.forEach(function (p, i) {
        var y = 122 + i * 44;
        o += g(36 + i * 8, '<circle cx="410" cy="' + (y + 14) + '" r="14" fill="' + ['#FF9F0A', '#5E5CE6', '#FF375F', '#30D158'][i] + '"/>' + t(410, y + 19, p.charAt(0), 13, 700, '#fff', 'middle') + t(434, y + 19, p, 14, 600) + '<circle cx="540" cy="' + (y + 14) + '" r="11" fill="#30D158"/>' + check(540, y + 15, '#fff', .65));
      });
      o += g(60, box(600, 70, 150, 120, 16, 'color-mix(in srgb,' + ink.C + ' 14%,' + CARD + ')', ink.C) + t(675, 130, '85%', 34, 800, TXT, 'middle') + t(675, 156, 'checked in', 13, 600, MUT, 'middle') + t(675, 180, 'live', 11, 700, '#30D158', 'middle'));
      o += g(70, box(600, 206, 150, 114, 16) + t(675, 246, 'Agenda', 14, 700, TXT, 'middle') + bar(620, 262, 110, 72) + bar(620, 282, 80, 74) + bar(620, 302, 96, 76));
      return scene(o, ['Book', 'Get a QR ticket', 'Scan at the door', 'Track live']);
    },
    edi: function () {
      var o = g(0, box(40, 60, 200, 260, 16) + t(60, 92, 'Client', 15, 700) + t(60, 114, 'Lia Capital', 13, 500, MUT) + box(60, 134, 160, 34, 10, 'color-mix(in srgb,' + ink.C + ' 12%,' + CARD + ')', 'transparent') + t(72, 156, 'Key ••••••••a9f2', 13, 600, TXT));
      o += g(6, pill(60, 188, 80, 'Create key', ink.C) + pill(60, 224, 100, 'Subscribe', 'color-mix(in srgb,' + ink.C + ' 18%,transparent)', ink.C));
      o += path('M240 160C270 160 270 160 292 160', 18, ink.C, 2.5);
      o += g(20, '<rect x="294" y="60" width="270" height="260" rx="16" fill="#0f1117" stroke="' + LINE + '"/><circle cx="314" cy="80" r="5" fill="#FF5F57"/><circle cx="332" cy="80" r="5" fill="#FEBC2E"/><circle cx="350" cy="80" r="5" fill="#28C840"/>' + t(312, 118, 'GET /v1/prices?isin=…', 13, 600, '#a5b4fc') + t(312, 142, 'Authorization: Bearer ••••', 12, 500, '#94a3b8'));
      o += g(36, t(312, 176, '200 OK', 14, 800, '#30D158') + t(312, 200, '{ "isin": "GB00…", "close": 101.42,', 12, 500, '#e2e8f0') + t(312, 220, '  "currency": "GBP", "date": "…" }', 12, 500, '#e2e8f0') + '<rect class="blink" x="312" y="238" width="9" height="16" fill="#a5b4fc"/>');
      o += g(48, box(306, 268, 246, 40, 10, '#1b1e29', 'transparent') + t(320, 293, 'Rate limit 62 / 1000', 12, 600, '#94a3b8') + '<rect x="470" y="283" width="70" height="8" rx="4" fill="#2b3040"/><rect x="470" y="283" width="26" height="8" rx="4" fill="' + ink.C + '"/>');
      o += path('M564 190C590 190 590 190 606 190', 54, ink.C, 2.5);
      o += g(56, box(608, 60, 160, 260, 16) + t(628, 92, 'Subscriptions', 14, 700));
      ['Equities', 'Fixed income', 'FX rates', 'Corp. actions'].forEach(function (l, i) {
        var y = 112 + i * 48, on = i !== 2;
        o += g(62 + i * 5, t(628, y + 24, l, 13, 600) + '<rect x="718" y="' + (y + 8) + '" width="34" height="20" rx="10" fill="' + (on ? ink.C : LINE) + '"/><circle cx="' + (on ? 742 : 728) + '" cy="' + (y + 18) + '" r="8" fill="#fff"/>');
      });
      return scene(o, ['Get a key', 'Call the API', 'Manage plans', 'Monitor usage']);
    },
    strakin: function () {
      var o = g(0, box(110, 30, 580, 330, 16) + '<line x1="110" x2="690" y1="64" y2="64" stroke="' + LINE + '"/><circle cx="132" cy="47" r="5" fill="#FF5F57"/><circle cx="150" cy="47" r="5" fill="#FEBC2E"/><circle cx="168" cy="47" r="5" fill="#28C840"/><rect x="230" y="38" width="260" height="18" rx="9" fill="' + LINE + '" opacity=".6"/>');
      o += g(10, '<rect x="134" y="82" width="26" height="26" rx="8" fill="' + ink.C + '"/>' + bar(176, 91, 70, 12, TXT, 8) + bar(520, 91, 40, 12) + bar(572, 91, 40, 14) + bar(624, 91, 40, 16));
      o += g(22, t(134, 168, 'We build brands', 30, 800) + t(134, 202, 'that scale online.', 30, 800, ink.C));
      o += bar(134, 222, 260, 30) + bar(134, 240, 200, 32) + g(40, '<rect x="134" y="262" width="110" height="34" rx="17" fill="' + ink.C + '"/>' + t(189, 284, 'Get started', 13, 700, '#fff', 'middle'));
      o += g(36, '<rect x="440" y="116" width="226" height="170" rx="14" fill="color-mix(in srgb,' + ink.C + ' 16%,' + CARD + ')" stroke="' + LINE + '"/><circle cx="520" cy="190" r="26" fill="' + ink.C + '" opacity=".85"/><path d="M446 284L506 222 548 264 580 236 660 284z" fill="' + ink.C + '" opacity=".45"/>');
      [0, 1, 2].forEach(function (i) { o += g(54 + i * 6, box(134 + i * 188, 304, 172, 44, 12) + '<circle cx="' + (156 + i * 188) + '" cy="326" r="9" fill="' + ink.C + '" opacity="' + (1 - i * .22) + '"/>' + bar(176 + i * 188, 316, 90, 54 + i * 6, TXT, 7) + bar(176 + i * 188, 332, 60, 56 + i * 6, LINE, 6)); });
      o += g(78, pill(612, 14, 80, '● Live', '#30D158'));
      o += '<g><path d="M0 0l16 6-7 2-3 7z" fill="' + TXT + '" stroke="' + CARD + '" stroke-width="1.5"><animateMotion dur="10s" repeatCount="indefinite" path="M180 120C220 180 190 250 189 280C260 300 440 330 600 140" keyPoints="0;.3;.42;.8;1" keyTimes="0;.3;.45;.8;1" calcMode="linear"/></path></g>';
      return scene(o, ['Brand', 'Design', 'Build', 'Launch']);
    },
  };
});

/* ---- assets/js/story-art.js ---- */
/* Story art: one looping, inline-SVG animation per project that tells its story in four beats.
 * Pure SVG + CSS keyframes, no dependencies, ~no network cost. Respects prefers-reduced-motion.
 * API: storyArt(project) -> SVG markup string (viewBox 800x450). Colours follow the page theme. */
JB.module('caseArt.storyArt', (JB) => {
  const { addMotionStyles } = JB.require('caseArt.parts.StoryArtMotion');
  const { ink } = JB.require('caseArt.parts.StoryArtPen');

  addMotionStyles();

  var ART = {
    ...JB.require('caseArt.parts.StoryArtScenesProducts'),
    ...JB.require('caseArt.parts.StoryArtScenesHealth'),
    ...JB.require('caseArt.parts.StoryArtScenesEducation'),
    ...JB.require('caseArt.parts.StoryArtScenesPlatforms'),
  };

  function storyArt(p) {
    ink.C = p.color || '#1447e6';
    var f = ART[p.id];
    return f ? f() : '';
  }

  return storyArt;
});
window.storyArt = JB.require('caseArt.storyArt');
