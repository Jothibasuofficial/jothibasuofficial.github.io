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

/* ---- assets/js/case-art/pen.js ---- */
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

/* ---- assets/js/case-art/scenes-work.js ---- */
/** Scenes: how work moves. */
JB.module('caseArt.parts.CaseArtScenesWork', (JB) => {
  const { C, LINE, a, card, t, tick, split, MUT, dot, draw, BAD, tint, ln, pill, sk, doc, r, OK, BG, face } = JB.require('caseArt.parts.CaseArtPen');

  return {
    /* steps that complete one by one */
    checklist: function (p) {
      var o = a('up', 0, card(72, 26, 256, 228) + t(94, 58, p[0] || 'Workflow', 15, 800));
      split(p[1], 'Plan,Assess,Test,Conclude').forEach(function (s, i) {
        var y = 92 + i * 40;
        o += a('up', .15 + i * .08, '<circle cx="106" cy="' + y + '" r="10.500" fill="none" stroke="' + LINE + '" stroke-width="2"/>' + t(130, y + 5, s, 14, 600)) + tick(106, y, .7 + i * .42, C);
      });
      return o;
    },
    /* left items find their match on the right */
    mapping: function (p) {
      var L = split(p[1], 'Bank,Sales,Rent'), R = split(p[3], 'Cash,Revenue,Occupancy'), to = [1, 0, 2], o = t(34, 52, p[0] || 'From', 13, 700, MUT) + t(366, 52, p[2] || 'To', 13, 700, MUT, 'end');
      L.forEach(function (s, i) { o += a('up', i * .08, card(34, 68 + i * 58, 118, 42, 11) + t(48, 94 + i * 58, s, 13.5, 700)); });
      R.forEach(function (s, i) { o += a('up', .2 + i * .08, card(248, 68 + i * 58, 118, 42, 11) + t(262, 94 + i * 58, s, 13.5, 700)); });
      L.forEach(function (s, i) { var y1 = 89 + i * 58, y2 = 89 + to[i] * 58; o += draw('M152 ' + y1 + 'C200 ' + y1 + ' 200 ' + y2 + ' 248 ' + y2, .7 + i * .35, .6) + a('pop', 1.2 + i * .35, dot(248, y2, 5, C) + dot(152, y1, 5, C)); });
      return o;
    },
    /* many entries, a few stand out */
    scatter: function () {
      var o = a('up', 0, card(40, 26, 320, 228)) + ln('M66 52V224H338', LINE, 2), s = 7, hot = [[286, 84], [222, 72], [316, 122]];
      for (var i = 0; i < 34; i++) { s = (s * 37 + 11) % 101; var x = 82 + i * 7.2, y = 206 - i * 1.5 - s * .55; o += a('pop', .15 + i * .02, dot(x.toFixed(1), y.toFixed(1), 4, tint(C, 45))); }
      hot.forEach(function (h, i) { o += a('pop', 1.1 + i * .22, dot(h[0], h[1], 13, tint(BAD, 24)) + dot(h[0], h[1], 5.5, BAD)); });
      return o + pill(82, 46, 116, 'Look closer', BAD, 1.8);
    },
    /* a scan line reads the page and pulls the fields out */
    docscan: function (p) {
      var o = doc(40, 30, 150, 220, 0) + a('up', .1, sk(60, 62, 60, tint(C, 50), 9) + sk(60, 92, 108) + sk(60, 112, 88) + sk(60, 142, 108) + sk(60, 162, 72) + sk(60, 192, 98) + sk(60, 212, 54));
      o += '<g class="scan" style="--d:.4s;--dy:176px"><rect x="34" y="36" width="162" height="26" fill="' + C + '" opacity=".13"/><path d="M34 62h162" stroke="' + C + '" stroke-width="2.500"/></g>';
      split(p[0], 'Date,Supplier,Amount').forEach(function (s, i) { var y = 48 + i * 66; o += draw('M168 ' + (96 + i * 50) + 'C200 ' + (96 + i * 50) + ' 200 ' + (y + 22) + ' 226 ' + (y + 22), .75 + i * .4, .35, C, 2) + a('left', .95 + i * .4, card(226, y, 140, 46, 12) + t(242, y + 28, s, 14, 700)) + tick(346, y + 23, 1.25 + i * .4); });
      return o;
    },
    /* picked out of the whole */
    sampling: function (p) {
      var all = p[2] === 'most', o = a('up', 0, card(50, 26, 300, 228) + t(72, 56, p[0] || 'All items', 13.5, 700)), pick = [3, 9, 16, 22, 28, 35, 41, 46], n = 0;
      for (var i = 0; i < 50; i++) { var x = 84 + (i % 10) * 25.8, y = 84 + Math.floor(i / 10) * 26, on = all ? i % 9 !== 7 && i < 46 : pick.indexOf(i) > -1; o += dot(x, y, 7, LINE); if (on) o += a('pop', all ? .3 + i * .035 : .6 + (n++) * .16, dot(x, y, 8.5, C)); }
      return o + a('up', .3, dot(80, 228, 7, C) + t(96, 233, p[1] || 'In the sample', 13.5, 700));
    },
    /* one document feeds the next */
    flow: function (p) {
      var o = '';
      split(p[0], 'Input,Process,Result').forEach(function (s, i) {
        var y = 26 + i * 80; if (i) o += draw('M' + (112 + (i - 1) * 44) + ' ' + (y - 18) + 'v8a10 10 0 0 0 10 10h22', .35 + i * .5, .35);
        o += a('up', i ? .55 + i * .5 : 0, card(46 + i * 44, y, 220, 62) + r(60 + i * 44, y + 14, 34, 34, 9, tint(C, 20)) + ln('M' + (69 + i * 44) + ' ' + (y + 25) + 'h16M' + (69 + i * 44) + ' ' + (y + 31) + 'h16M' + (69 + i * 44) + ' ' + (y + 37) + 'h9', C, 2.2) + t(108 + i * 44, y + 37, s, 14.5, 700));
      });
      return o;
    },
    /* read, sign, done */
    signature: function (p) {
      return doc(86, 20, 228, 240, 0) + a('up', .1, t(110, 56, p[0] || 'Document', 15, 800) + sk(110, 78, 176) + sk(110, 96, 150) + sk(110, 114, 164) + sk(110, 132, 110)) +
        a('up', .25, '<path d="M110 218H232" stroke="' + LINE + '" stroke-width="2"/>' + t(110, 238, p[1] || 'Signature', 13, 600, MUT)) +
        draw('M114 206c14-34 26-38 24-18s-14 26-6 16 16-22 18-12-2 18 8 6 12-12 14-2 8 6 14-4 12 2 20 0 14-8 22-6', .6, 1.3, C, 3) + tick(284, 208, 1.9, OK, 19);
    },
    /* a request goes out, the document comes back */
    request: function (p) {
      return face(52, 66, 20, MUT, 0) + a('left', .15, '<g class="sh"><path d="M84 40h176a14 14 0 0 1 14 14v22a14 14 0 0 1-14 14H84z" fill="' + BG + '" stroke="' + LINE + '"/></g>' + t(102, 70, p[0] || 'Please send the file', 14, 700)) +
        face(348, 164, 20, C, .7) + a('right', .85, '<path d="M316 116H164a14 14 0 0 0-14 14v52a14 14 0 0 0 14 14h152z" fill="' + tint(C, 16) + '" stroke="' + C + '" stroke-opacity=".35"/>' + r(166, 132, 34, 46, 7, BG, C) + ln('M174 148h18M174 156h18M174 164h10', C, 2) + t(214, 151, p[1] || 'statement.pdf', 14, 700)) +
        '<g class="growx" style="--d:1.2s;--t:.7s">' + sk(214, 164, 84, C) + '</g>' + a('up', 2, r(118, 222, 164, 34, 17, tint(OK, 18)) + t(152, 244, p[2] || 'Received', 14, 700)) + tick(136, 239, 2.15);
    },
  };
});

/* ---- assets/js/case-art/scenes-checks.js ---- */
/** Scenes: checks and matches. */
JB.module('caseArt.parts.CaseArtScenesChecks', (JB) => {
  const { C, LINE, a, card, t, tick, split, MUT, dot, draw, BAD, tint, ln, pill, sk, doc, r, OK, BG, face, TXT, WARN } = JB.require('caseArt.parts.CaseArtPen');

  return {
    /* the page writes itself */
    report: function (p) {
      var o = a('up', 0, '<g transform="rotate(-6 200 140)">' + card(110, 26, 190, 224, 12) + '</g>') + doc(104, 22, 196, 236, .1) + a('up', .25, t(126, 58, p[0] || 'Report', 15, 800));
      [148, 128, 142].forEach(function (w, i) { o += '<g class="growx" style="--d:' + (.45 + i * .16) + 's;--t:.4s">' + sk(126, 76 + i * 17, w) + '</g>'; });
      [34, 52, 26, 62, 44].forEach(function (h, i) { o += '<g class="growy" style="--d:' + (.95 + i * .1) + 's">' + r(128 + i * 29, 210 - h, 19, h, 4, i === 3 ? C : tint(C, 34)) + '</g>'; });
      return o + ln('M126 211h146', LINE, 2) + a('up', 1.5, sk(126, 226, 90)) + tick(286, 236, 1.8, OK, 18);
    },
    /* the person and the owners behind the company */
    idcheck: function () {
      return a('up', 0, card(26, 74, 160, 124) + '<path d="M26 98V88a14 14 0 0 1 14-14h132a14 14 0 0 1 14 14v10z" fill="' + C + '"/>' + r(42, 112, 46, 58, 8, tint(C, 18)) + dot(65, 132, 9, C) + '<path d="M48 170c0-26 34-26 34 0z" fill="' + C + '"/>' + sk(100, 118, 68, TXT, 8) + sk(100, 138, 54) + sk(100, 154, 62) + sk(42, 180, 90)) + tick(180, 196, .7, OK, 15) +
        a('up', .45, card(242, 34, 116, 50, 12) + t(300, 64, 'Company', 14, 700, TXT, 'middle')) + draw('M300 84v26M300 110H256v30M300 110h44v30', .8, .6, C, 2.2) +
        face(256, 164, 24, C, 1.25) + face(344, 164, 24, C, 1.4) + a('up', 1.5, t(256, 208, 'Owner', 13, 700, TXT, 'middle') + t(344, 208, 'Owner', 13, 700, TXT, 'middle')) + tick(275, 182, 1.75, OK, 9) + tick(363, 182, 1.95, OK, 9);
    },
    /* one name against every list */
    screening: function (p) {
      var o = a('up', 0, card(60, 22, 280, 236));
      split(p[0], 'PEPs,Sanctions,Watchlists,Adverse media').forEach(function (s, i) { var y = 34 + i * 54; o += (i ? '<path d="M80 ' + y + 'H320" stroke="' + LINE + '"/>' : '') + a('up', .1 + i * .07, t(82, y + 33, s, 14.5, 700)) + pill(250, y + 16, 72, 'Clear', OK, .8 + i * .4); });
      return o + '<g class="scan" style="--d:.45s;--dy:162px;--t:1.7s"><rect x="60" y="36" width="280" height="50" rx="8" fill="' + C + '" opacity=".1"/><g transform="translate(218 60)"><circle r="10" fill="' + BG + '" stroke="' + C + '" stroke-width="3"/><path d="M7.500 7.500l8 8" stroke="' + C + '" stroke-width="3.500" stroke-linecap="round"/></g></g>';
    },
    /* possible matches are sorted */
    match: function () {
      var o = a('up', 0, r(30, 54, 156, 200, 14, 'none', tint(C, 38), 'stroke-dasharray="5 6"') + r(214, 54, 156, 200, 14, 'none', tint(C, 38), 'stroke-dasharray="5 6"') + t(108, 40, 'Possible match', 13.5, 700, MUT, 'middle') + t(292, 40, 'Cleared', 13.5, 700, MUT, 'middle'));
      function m(x, y, col) { return card(x, y, 132, 52, 12) + dot(x + 24, y + 26, 12, tint(col, 24)) + dot(x + 24, y + 26, 5, col) + sk(x + 46, y + 16, 66, TXT, 7) + sk(x + 46, y + 31, 46); }
      o += a('up', .15, m(42, 190, WARN)) + a('move', .7, m(226, 66, OK), '--dx:-184px') + tick(346, 78, 1.35, OK, 9) + a('move', 1.4, m(226, 128, OK), '--dx:-184px') + tick(346, 140, 2.05, OK, 9);
      return o + pill(56, 146, 104, 'Kept open', WARN, 2.2);
    },
    /* the needle settles */
    gauge: function (p) {
      var o = a('up', 0, card(46, 18, 308, 244)) + '<g fill="none" stroke-width="20">' + ln('M118 142A82 82 0 0 1 154 74', OK, 20, 'style="stroke-linecap:butt"') + ln('M163 69A82 82 0 0 1 237 69', WARN, 20, 'style="stroke-linecap:butt"') + ln('M246 74A82 82 0 0 1 282 142', BAD, 20, 'style="stroke-linecap:butt"') + '</g>';
      o += '<g class="needle" style="--d:.4s"><path d="M200 142L168 90" stroke="' + TXT + '" stroke-width="6" stroke-linecap="round"/></g>' + dot(200, 142, 10, TXT) + a('pop', 1.3, t(200, 174, p[1] || 'Low risk', 17, 800, TXT, 'middle'));
      split(p[0], 'Customer,Geography,Service').forEach(function (s, i) { var x = 68 + i * 92; o += t(x, 208, s, 13, 700, MUT) + sk(x, 220, 80, LINE, 9) + '<g class="growx" style="--d:' + (1.4 + i * .18) + 's;--t:.5s">' + sk(x, 220, [30, 52, 22][i], [OK, WARN, OK][i], 9) + '</g>'; });
      return o;
    },
    /* one client needs a closer look */
    alert: function () {
      var o = ''; for (var i = 0; i < 5; i++) o += face(56 + i * 72, 68, 23, i === 3 ? WARN : MUT, i * .08);
      o += a('ring', .7, '<circle cx="272" cy="68" r="31" fill="none" stroke="' + WARN + '" stroke-width="3"/>') + a('pop', .8, dot(291, 48, 11, WARN) + t(291, 53.5, '!', 14, 800, '#fff', 'middle')) + draw('M272 104v24', 1, .25, WARN, 2.5);
      return o + a('up', 1.2, card(108, 130, 256, 122) + face(144, 168, 20, WARN, 1.3) + t(176, 164, 'Higher risk', 15, 800) + t(176, 184, 'Takes a closer look', 13, 600, MUT)) + '<g class="growx" style="--d:1.7s;--t:.5s">' + sk(126, 206, 210, tint(WARN, 60)) + '</g><g class="growx" style="--d:1.9s;--t:.5s">' + sk(126, 224, 150) + '</g>';
    },
    /* the system keeps watching */
    monitor: function (p) {
      var o = a('up', 0, card(30, 22, 340, 236)) + '<path d="M50 190H350" stroke="' + LINE + '" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>' + draw('M50 190h46l10-26 14 48 12-30 7 8h42l10-26 14 48 12-30 7 8h42l10-26 14 48 12-30 7 8h41', .25, 2.2, C, 3);
      split(p[0], 'New match,Check due,ID expiring').forEach(function (s, i) { var x = [44, 142, 238][i], y = [100, 66, 100][i], w = [106, 110, 118][i]; o += draw('M' + (x + w / 2) + ' ' + (y + 28) + 'V160', .75 + i * .6, .2, LINE, 2) + pill(x, y, w, s, [BAD, C, WARN][i], .85 + i * .6); });
      return o + a('up', .1, dot(52, 48, 5, OK) + t(64, 53, p[1] || 'Watching', 13.5, 700)) + '<circle class="live" cx="52" cy="48" r="5" fill="none" stroke="' + OK + '" stroke-width="2"/>' + t(50, 236, 'Today', 13, 600, MUT);
    },
    /* what is in, what is missing */
    slots: function (p) {
      var o = '';
      split(p[0], 'Passport,Address proof,Company file,Bank letter').forEach(function (s, i) {
        var x = 46 + (i % 2) * 160, y = 22 + Math.floor(i / 2) * 122, miss = i === 3;
        o += miss ? a('up', .3, r(x, y, 148, 112, 14, tint(WARN, 7), WARN, 'stroke-width="2" stroke-dasharray="6 6"') + ln('M' + (x + 74) + ' ' + (y + 28) + 'v28M' + (x + 60) + ' ' + (y + 42) + 'h28', WARN, 3) + t(x + 74, y + 82, s, 13.5, 700, TXT, 'middle') + t(x + 74, y + 100, 'Missing', 13, 700, MUT, 'middle')) :
          r(x, y, 148, 112, 14, 'none', tint(C, 38), 'stroke-dasharray="5 6"') + a('drop', .25 + i * .38, card(x, y, 148, 112) + r(x + 56, y + 18, 36, 46, 7, tint(C, 18)) + ln('M' + (x + 65) + ' ' + (y + 34) + 'h18M' + (x + 65) + ' ' + (y + 42) + 'h18M' + (x + 65) + ' ' + (y + 50) + 'h10', C, 2.2) + t(x + 74, y + 92, s, 13.5, 700, TXT, 'middle')) + tick(x + 130, y + 18, .65 + i * .38);
      });
      return o;
    },
  };
});

/* ---- assets/js/case-art/scenes-people.js ---- */
/** Scenes: people and schedules. */
JB.module('caseArt.parts.CaseArtScenesPeople', (JB) => {
  const { C, LINE, a, card, t, tick, split, MUT, dot, draw, BAD, tint, ln, pill, sk, doc, r, OK, BG, face, TXT, WARN, K, bell } = JB.require('caseArt.parts.CaseArtPen');

  return {
    /* passed from hand to hand */
    stages: function (p) {
      var o = '<path d="M84 88H316" stroke="' + LINE + '" stroke-width="4" stroke-linecap="round"/>' + draw('M84 88H316', .5, 1.4, C, 4);
      split(p[0], 'Prepared,Reviewed,Signed off').forEach(function (s, i) { var x = 84 + i * 116; o += dot(x, 88, 35, BG) + face(x, 88, 31, C, i * .1) + a('up', .15 + i * .1, t(x, 144, s, 14, 700, TXT, 'middle')) + tick(x + 23, 110, .5 + i * .68, OK, 11); });
      o += a('up', .3, card(60, 170, 280, 84));
      for (var i = 0; i < 3; i++) o += a('left', .75 + i * .68, dot(82, 191 + i * 21, 4, C) + sk(98, 187.5 + i * 21, [150, 172, 128][i]) + sk(290, 187.5 + i * 21, 30, tint(C, 40)));
      return o;
    },
    /* everything on one screen */
    dashboard: function (p) {
      var o = a('up', 0, card(30, 18, 340, 244));
      split(p[0], 'Clients,Screenings,Cases,Actions').forEach(function (s, i) { var x = 46 + (i % 2) * 158, y = 34 + Math.floor(i / 2) * 64; o += a('up', .15 + i * .1, r(x, y, 150, 54, 11, tint(C, 7)) + t(x + 14, y + 24, s, 13.5, 700)) + '<g class="growx" style="--d:' + (.5 + i * .12) + 's;--t:.7s">' + sk(x + 14, y + 36, [104, 76, 58, 40][i], [C, OK, WARN, BAD][i], 8) + '</g>'; });
      return o + ln('M46 244H354', LINE, 2) + '<path class="fade" style="--d:1.5s" d="M46 226C80 226 90 186 124 192S170 226 206 208 250 176 284 186 330 196 354 176V243H46z" fill="' + C + '" opacity=".13"/>' + draw('M46 226C80 226 90 186 124 192S170 226 206 208 250 176 284 186 330 196 354 176', .8, 1.1, C, 3) + a('pop', 1.8, dot(354, 176, 6, C));
    },
    /* papers land in one folder */
    library: function (p) {
      var o = '<path d="M74 106a14 14 0 0 1 14-14h66l18 20h140a14 14 0 0 1 14 14v112a14 14 0 0 1-14 14H88a14 14 0 0 1-14-14z" fill="' + tint(C, 34) + '"/>';
      split(p[0], 'Blood test,Scan,Prescription').forEach(function (s, i) { var y = [36, 66, 96][i], x = 96 + i * 8; o += a('drop', .2 + i * .4, card(x, y, 192, 110, 12) + t(x + 18, y + 24, s, 14, 700) + sk(x + 152, y + 14, 24, tint(C, 45))); });
      return o + '<path d="M66 146a12 12 0 0 1 12-13h244a12 12 0 0 1 12 13l-9 96a14 14 0 0 1-14 12H89a14 14 0 0 1-14-12z" fill="' + C + '"/>' + a('fade', .4, t(200, 202, p[1] || 'All records', 16, 800, K, 'middle'));
    },
    /* numbers become a picture */
    chart: function (p) {
      var o = a('up', 0, card(36, 22, 328, 236)), h = [58, 84, 70, 112, 98, 142], pts = [];
      for (var k = 0; k < 4; k++) o += '<path d="M58 ' + (66 + k * 48) + 'H342" stroke="' + LINE + '"/>';
      h.forEach(function (v, i) { var x = 68 + i * 46; pts.push((x + 14) + ' ' + (194 - v)); o += '<g class="growy" style="--d:' + (.2 + i * .1) + 's">' + r(x, 210 - v, 28, v, 6, i === 5 ? C : tint(C, 32)) + '</g>'; });
      split(p[0], 'Jan,Feb,Mar,Apr,May,Jun').forEach(function (s, i) { o += t(82 + i * 46, 234, s, 13, 600, MUT, 'middle'); });
      return o + draw('M' + pts.join('L'), .95, .9, TXT, 2.5) + a('pop', 1.8, dot(312, 52, 6, TXT));
    },
    /* one centre, connected people or places */
    community: function (p) {
      var pos = [[78, 66], [200, 40], [322, 66], [96, 214], [304, 214]], places = p[1] === 'places', L = split(p[2], ''), o = '';
      pos.forEach(function (q, i) { o += draw('M200 138L' + q[0] + ' ' + q[1], .3 + i * .16, .4, tint(C, 50), 2.5); });
      pos.forEach(function (q, i) { o += places ? a('pop', .5 + i * .16, '<g class="sh">' + r(q[0] - 25, q[1] - 23, 50, 46, 12, BG, LINE) + '</g>' + ln('M' + (q[0] - 9) + ' ' + (q[1] + 13) + 'v-26h18v26zM' + (q[0] - 4) + ' ' + (q[1] - 6) + 'h.1M' + (q[0] + 4) + ' ' + (q[1] - 6) + 'h.1M' + (q[0] - 4) + ' ' + (q[1] + 1) + 'h.1M' + (q[0] + 4) + ' ' + (q[1] + 1) + 'h.1M' + q[0] + ' ' + (q[1] + 13) + 'v-5', C, 2.2)) : dot(q[0], q[1], 27, BG) + face(q[0], q[1], 25, C, .5 + i * .16); });
      return o + a('ring', 1.4, '<circle cx="200" cy="138" r="42" fill="none" stroke="' + C + '" stroke-width="3"/>') + a('pop', 0, dot(200, 138, 36, C) + t(200, 143.5, p[0] || 'You', 15, 800, K, 'middle'));
    },
    /* live progress with a nudge at the end */
    status: function (p) {
      var L = split(p[0], 'Collected,Testing,Ready'), o = a('up', 0, card(58, 22, 284, 236)), gap = 168 / (L.length - 1);
      o += '<path d="M96 56V224" stroke="' + LINE + '" stroke-width="4" stroke-linecap="round"/>' + draw('M96 56V224', .4, 1.5, C, 4);
      L.forEach(function (s, i) { var y = 56 + i * gap, d = .4 + i * 1.5 / (L.length - 1); o += dot(96, y, 13, BG) + '<circle cx="96" cy="' + y + '" r="11" fill="' + BG + '" stroke="' + LINE + '" stroke-width="2.500"/>' + tick(96, y, d, C, 13) + a('up', .1 + i * .08, t(126, y + 1, s, 15, 700)) + '<g class="growx" style="--d:' + d + 's;--t:.4s">' + sk(126, y + 11, [92, 118, 76, 104][i]) + '</g>'; });
      return o + bell(318, 46, 2.05);
    },
    /* only the people you choose */
    share: function (p) {
      var L = split(p[0], 'Family,Doctor,Others'), o = doc(34, 62, 124, 156, 0) + a('up', .1, sk(54, 92, 50, tint(C, 50), 9) + sk(54, 116, 84) + sk(54, 134, 64)) + a('pop', .4, r(76, 170, 40, 32, 8, C) + ln('M85 170v-7a11 11 0 0 1 22 0v7', C, 4) + dot(96, 185, 4, K));
      [58, 140, 222].forEach(function (y, i) { var on = i < 2; o += on ? draw('M158 140C212 140 206 ' + y + ' 262 ' + y, .7 + i * .35, .5) : '<path d="M158 140C212 140 206 ' + y + ' 262 ' + y + '" fill="none" stroke="' + LINE + '" stroke-width="2.500" stroke-dasharray="4 7" stroke-linecap="round"/>'; o += face(288, y, 24, on ? C : MUT, .2 + i * .1) + (on ? tick(308, y + 17, 1.25 + i * .35, OK, 10) : ''); });
      return o + a('up', 1.2, t(322, 54, L[0], 13.5, 700) + t(322, 136, L[1], 13.5, 700) + t(322, 218, L[2] || 'Others', 13.5, 600, MUT));
    },
    /* the line against its healthy range */
    glucose: function (p) {
      var pts = [[60, 170], [104, 142], [148, 156], [192, 74], [236, 122], [280, 146], [330, 130]], o = a('up', 0, card(32, 24, 336, 232));
      o += '<g class="growx" style="--d:.2s;--t:.6s">' + r(50, 106, 300, 70, 8, tint(OK, 15)) + '</g>' + a('fade', .6, t(62, 124, p[0] || 'Healthy range', 13, 700, MUT)) + draw('M60 170C78 170 86 142 104 142S130 156 148 156 172 74 192 74 214 122 236 122 260 146 280 146 310 130 330 130', .5, 1.6, C, 3.5);
      pts.forEach(function (q, i) { var hi = i === 3; o += a('pop', .55 + i * .23, dot(q[0], q[1], hi ? 9 : 6, hi ? WARN : C) + dot(q[0], q[1], hi ? 3.5 : 2.2, BG)); });
      return o + pill(212, 46, 74, 'High', WARN, 1.5) + a('up', .3, ['Mon', 'Wed', 'Fri', 'Sun'].map(function (s, i) { return t(60 + i * 90, 234, s, 13, 600, MUT, 'middle'); }).join(''));
    },
  };
});

/* ---- assets/js/case-art/scenes-numbers.js ---- */
/** Scenes: numbers and records. */
JB.module('caseArt.parts.CaseArtScenesNumbers', (JB) => {
  const { C, LINE, a, card, t, tick, split, MUT, dot, draw, tint, ln, sk, r, OK, BG, TXT, WARN, K } = JB.require('caseArt.parts.CaseArtPen');

  return {
    /* the bill adds itself up */
    invoice: function (p) {
      var o = a('up', 0, '<g class="sh"><path d="M96 22h208v226l-17-12-17 12-18-12-17 12-18-12-17 12-18-12-17 12-18-12-17 12-17-12-17 12z" fill="' + BG + '" stroke="' + LINE + '" stroke-linejoin="round"/></g>' + t(118, 54, p[0] || 'Invoice', 16, 800));
      split(p[1], 'Blood panel,Glucose,Report').forEach(function (s, i) { var y = 88 + i * 30; o += a('left', .3 + i * .28, t(118, y, s, 13.5, 600) + sk(250, y - 9, 32, tint(C, 45), 8)); });
      return o + a('up', 1.2, '<path d="M118 166H282" stroke="' + LINE + '" stroke-width="2" stroke-dasharray="4 5"/>' + t(118, 196, 'Total', 15, 800)) + '<g class="growx" style="--d:1.35s;--t:.45s">' + sk(222, 185, 60, C, 12) + '</g>' + a('stamp', 1.95, '<g transform="rotate(-9 308 84)">' + r(262, 62, 92, 44, 10, tint(OK, 16), OK, 'stroke-width="3"') + t(308, 90, p[2] || 'Paid', 18, 800, OK, 'middle') + '</g>');
    },
    /* work moves across the board */
    kanban: function (p) {
      var L = split(p[0], 'Received,In lab,Reported'), o = '';
      L.forEach(function (s, i) { o += a('up', i * .08, r(24 + i * 120, 24, 112, 232, 14, tint(C, 6), LINE) + t(38 + i * 120, 50, s, 13.5, 700)); });
      function c(x, y, col) { return card(x, y, 92, 48, 10) + sk(x + 12, y + 13, 24, col, 7) + sk(x + 12, y + 28, 60); }
      return o + a('up', .2, c(34, 64, tint(C, 50))) + a('up', .25, c(154, 64, tint(C, 50))) + a('up', .3, c(274, 64, OK)) + a('move', .7, c(154, 122, WARN), '--dx:-120px') + a('move', 1.4, c(274, 122, OK), '--dx:-120px') + tick(356, 126, 2.1, OK, 9);
    },
    /* each role sees only its own part */
    roles: function (p) {
      var R = split(p[0], 'Front desk,Technician,Manager'), H = split(p[1], 'Billing,Tests,Reports'), on = [[1, 0, 0], [0, 1, 1], [1, 1, 1]], o = a('up', 0, card(24, 30, 352, 220)), n = 0;
      H.forEach(function (s, i) { o += t(186 + i * 72, 62, s, 13, 700, MUT, 'middle'); });
      R.forEach(function (s, j) { var y = 104 + j * 52; o += '<path d="M42 ' + (y - 27) + 'H358" stroke="' + LINE + '"/>' + a('up', .1 + j * .1, t(44, y + 5, s, 14, 700)); H.forEach(function (_, i) { var x = 166 + i * 72; o += r(x, y - 11, 40, 22, 11, LINE); if (on[j][i]) { o += a('fade', .6 + n * .2, r(x, y - 11, 40, 22, 11, C)) + '<circle class="knob" style="--d:' + (.6 + n * .2) + 's" cx="' + (x + 29) + '" cy="' + y + '" r="8" fill="#fff"/>'; n++; } else o += dot(x + 11, y, 8, BG); }); });
      return o;
    },
    /* the page rearranges to suit */
    layout: function () {
      return a('up', 0, card(100, 16, 200, 248, 12)) + a('move', .6, r(116, 32, 54, 34, 8, C) + t(143, 54, 'Logo', 13, 800, K, 'middle'), '--dx:114px') + a('move', .6, sk(218, 36, 66, TXT, 8) + sk(236, 52, 48), '--dx:-102px') +
        a('up', .2, r(116, 82, 168, 66, 8, tint(C, 10))) + a('up', .25, sk(130, 98, 140) + sk(130, 114, 120) + sk(130, 130, 132)) + a('move', 1.3, r(116, 162, 80, 62, 8, tint(C, 30)) + ln('M130 208v-16M144 208v-30M158 208v-22M172 208v-34', C, 6), '--dx:88px') + a('move', 1.3, r(204, 162, 80, 62, 8, tint(C, 10)) + sk(216, 178, 56) + sk(216, 194, 40), '--dx:-88px') + a('up', .35, sk(116, 240, 100)) +
        a('fade', 2, r(112, 158, 88, 70, 10, 'none', C, 'stroke-width="2" stroke-dasharray="5 5"') + [[112, 158], [200, 158], [112, 228], [200, 228]].map(function (q) { return dot(q[0], q[1], 5, BG, 'stroke="' + C + '" stroke-width="2.500"'); }).join(''));
    },
    /* scan and walk in */
    qr: function (p) {
      var o = a('up', 0, card(112, 14, 176, 252, 26) + sk(178, 26, 44, LINE, 6)), s = 5, u = 11;
      function f(x, y) { return r(x, y, u * 3, u * 3, 6, TXT) + r(x + 7, y + 7, u * 3 - 14, u * 3 - 14, 3, BG) + r(x + 12, y + 12, 9, 9, 2, TXT); }
      for (var i = 0; i < 100; i++) { s = (s * 31 + 17) % 97; var cx = i % 10, cy = Math.floor(i / 10); if ((cx < 4 && cy < 4) || (cx > 5 && cy < 4) || (cx < 4 && cy > 5) || s % 2) continue; o += a('fade', .1 + (cx + cy) * .03, r(145 + cx * u, 60 + cy * u, u - 2, u - 2, 2, TXT)); }
      o += a('fade', .1, f(145, 60) + f(222, 60) + f(145, 137)) + ln('M134 72V50h22M244 50h22v22M266 158v22h-22M156 180h-22v-22', C, 4);
      return o + '<g class="scan" style="--d:.7s;--dy:118px"><rect x="136" y="38" width="128" height="22" fill="' + C + '" opacity=".16"/><path d="M136 60h128" stroke="' + C + '" stroke-width="3"/></g>' + a('up', 2, r(132, 204, 136, 40, 20, tint(OK, 18)) + t(172, 229, p[0] || 'Come in', 14.5, 800)) + tick(154, 224, 2.15, OK, 12);
    },
    /* switch products on */
    subs: function () {
      var o = '';
      ['Product A', 'Product B', 'Product C'].forEach(function (s, i) { var y = 24 + i * 80, on = i < 2; o += a('up', i * .1, card(50, y, 300, 66) + r(66, y + 15, 36, 36, 10, tint(C, on ? 22 : 9)) + ln('M' + 76 + ' ' + (y + 40) + 'v-8M84 ' + (y + 40) + 'v-14M92 ' + (y + 40) + 'v-10', on ? C : MUT, 3) + t(118, y + 31, s, 14.5, 700) + sk(118, y + 42, [96, 74, 88][i]) + r(286, y + 21, 46, 25, 12.5, LINE)) + (on ? a('fade', .7 + i * .5, r(286, y + 21, 46, 25, 12.5, C)) + '<circle class="knob" style="--d:' + (.7 + i * .5) + 's;--dx:-21px" cx="319.500" cy="' + (y + 33.5) + '" r="9.500" fill="#fff"/>' : a('up', .2, dot(298.5, y + 33.5, 9.5, BG))); });
      return o;
    },
    /* one identity, used everywhere */
    brand: function () {
      var o = a('up', 0, card(28, 28, 166, 224)) + ln('M50 140H172M111 62V218', LINE, 1.5, 'stroke-dasharray="4 5"') + draw('M111 86a54 54 0 1 0 0 108 54 54 0 1 0 0-108', .3, .9, LINE, 2) + a('pop', .9, '<path d="M111 92l42 48-42 48-42-48z" fill="' + C + '"/><path d="M111 116l21 24-21 24-21-24z" fill="' + BG + '"/>');
      [C, tint(C, 55), tint(C, 22), TXT].forEach(function (c, i) { o += a('pop', .5 + i * .12, r(210 + i * 41, 28, 35, 56, 9, c)); });
      return o + a('up', .9, card(210, 98, 158, 78) + t(228, 151, 'Aa', 38, 800) + sk(288, 124, 62, TXT, 8) + sk(288, 142, 46)) + a('up', 1.2, r(210, 190, 158, 62, 14, C) + '<path d="M242 206l14 15-14 15-14-15z" fill="' + K + '"/>' + sk(268, 210, 78, K, 8) + sk(268, 226, 52, K, 6));
    },
    /* a wall of work, one piece steps forward */
    gallery: function () {
      var o = ''; for (var i = 0; i < 6; i++) { var x = 30 + (i % 3) * 116, y = 34 + Math.floor(i / 3) * 110; o += a('pop', i * .09, card(x, y, 106, 100, 12) + r(x + 8, y + 8, 90, 56, 7, tint(C, 12 + (i * 17) % 40)) + sk(x + 10, y + 74, 54, LINE, 7) + sk(x + 10, y + 86, 34, LINE, 6)); }
      return o + a('pop', 1, card(98, 44, 204, 186, 16) + r(110, 56, 180, 112, 10, C) + '<path d="M110 168l52-52 34 32 26-22 68 42z" fill="' + BG + '" opacity=".28"/>' + dot(254, 86, 12, BG, 'opacity=".5"') + sk(112, 184, 112, TXT, 10) + sk(112, 204, 74)) + a('ring', 1.5, r(98, 44, 204, 186, 16, 'none', C, 'stroke-width="3"'));
    },
    /* the same page at every size */
    responsive: function () {
      function dev(x, y, w, h, cols, d) { var o = card(x, y, w, h, 12) + sk(x + 12, y + 12, w * .3, TXT, 6) + r(x + 12, y + 28, w - 24, h * .26, 6, C), cw = (w - 24 - (cols - 1) * 7) / cols, y2 = y + 36 + h * .26, rows = cols === 1 ? 3 : 1, rh = (h - (y2 - y) - 12 - (rows - 1) * 7) / rows; for (var i = 0; i < cols * rows; i++) o += r(x + 12 + (i % cols) * (cw + 7), y2 + Math.floor(i / cols) * (rh + 7), cw, rh, 6, tint(C, 24)); return a('up', d, o); }
      return dev(22, 34, 254, 170, 3, .1) + dev(188, 78, 122, 158, 2, .65) + dev(296, 104, 82, 152, 1, 1.2);
    },
  };
});

/* ---- assets/js/case-art/scenes-daily.js ---- */
/** Scenes: daily habits, from pills to lessons. */
JB.module('caseArt.parts.CaseArtScenesDaily', (JB) => {
  const { C, K, LINE, a, card, t, tick, split, MUT, dot, draw, tint, ln, sk, r, OK, WARN, BAD, BG, TXT, bell } = JB.require('caseArt.parts.CaseArtPen');

  function capsule(x, y, col) { return '<g transform="rotate(-35 ' + x + ' ' + y + ')">' + r(x - 15, y - 7, 30, 14, 7, tint(col, 30)) + '<path d="M' + x + ' ' + (y - 7) + 'h8a7 7 0 0 1 0 14h-8z" fill="' + col + '"/></g>'; }

  return {
    /* the next dose rings, the taken ones are ticked */
    reminder: function (p) {
      var o = a('up', 0, card(40, 20, 236, 240));
      split(p[0], 'Morning,Afternoon,Night').forEach(function (s, i) {
        var y = 62 + i * 78, next = i === 2;
        o += (i ? '<path d="M60 ' + (y - 39) + 'H256" stroke="' + LINE + '"/>' : '') + a('up', .1 + i * .1, dot(76, y, 21, tint(C, 12)) + capsule(76, y, C) + t(110, y - 1, s, 14.5, 700) + sk(110, y + 11, [70, 86, 58][i]));
        o += next ? a('ring', 1.5, '<circle cx="244" cy="' + y + '" r="13" fill="none" stroke="' + C + '" stroke-width="3"/>') + a('pop', 1.3, dot(244, y, 5, C)) : tick(244, y, .5 + i * .4, OK, 12);
      });
      return o + draw('M258 218C286 218 296 190 296 164', 1.6, .3, C, 2.5) + a('up', 1.8, card(196, 100, 180, 62) + t(248, 128, p[1] || 'Time for your pill', 13, 800) + sk(248, 140, 84)) + bell(222, 131, 1.95);
    },
    /* one number finds its range */
    bands: function (p) {
      var L = split(p[1], 'Under,Normal,Over'), col = [WARN, OK, BAD], o = a('up', 0, card(36, 34, 328, 212) + t(60, 72, p[0] || 'Your range', 15, 800)) + a('pop', .3, t(200, 122, '21.3', 36, 800, TXT, 'middle'));
      L.forEach(function (s, i) { o += '<g class="growx" style="--d:' + (.5 + i * .18) + 's;--t:.4s">' + r(60 + i * 94, 162, 91, 20, 6, tint(col[i], i === 1 ? 100 : 45)) + '</g>' + a('up', .6 + i * .18, t(105 + i * 94, 208, s, 12, i === 1 ? 800 : 600, i === 1 ? TXT : MUT, 'middle')); });
      return o + '<g class="move" style="--d:1.2s;--dx:-108px"><path d="M200 158l-9-13h18z" fill="' + TXT + '"/></g>' + tick(258, 110, 1.9, OK, 11);
    },
    /* a shelf of courses, one is chosen */
    courses: function (p) {
      var o = '';
      split(p[0], 'Basics,Core,Patterns,Streams').forEach(function (s, i) {
        var x = 44 + (i % 2) * 162, y = 18 + Math.floor(i / 2) * 122 + (i % 2) * 12, on = i === 0;
        o += a('up', i * .12, '<g class="sh">' + r(x, y, 150, 110, 16, on ? C : BG, on ? 'none' : LINE) + '</g>' + t(x + 16, y + 30, s, 14, 800, on ? K : TXT) + r(x + 16, y + 42, 118, 6, 3, on ? K : LINE, null, on ? 'opacity=".35"' : ''));
        o += '<g class="growx" style="--d:' + (.6 + i * .15) + 's;--t:.6s">' + r(x + 16, y + 42, [84, 60, 38, 20][i], 6, 3, on ? K : C) + '</g>' + a('up', .2 + i * .12, ln('M' + (x + 75) + ' ' + (y + 68) + 'c-8-6-20-7-28-5v26c8-2 20-1 28 5 8-6 20-7 28-5V' + (y + 63) + 'c-8-2-20-1-28 5v26', on ? K : tint(C, 70), 2.4));
      });
      return o + a('ring', 1.5, r(44, 18, 150, 110, 16, 'none', C, 'stroke-width="3"')) + tick(184, 26, 1.4, OK, 14);
    },
    /* the ring closes as modules are finished */
    progress: function (p) {
      var o = a('up', 0, card(30, 34, 340, 212)) + '<circle cx="118" cy="136" r="54" fill="none" stroke="' + LINE + '" stroke-width="14"/>' + draw('M118 82a54 54 0 1 1-51.400 37.300', .3, 1.6, C, 14) + a('pop', 1.4, t(118, 144, '80%', 23, 800, TXT, 'middle')) + a('up', .1, t(118, 224, p[0] || 'Course', 13.5, 700, MUT, 'middle'));
      split(p[1], 'Module 1,Module 2,Module 3').forEach(function (s, i) {
        var y = 78 + i * 58;
        o += a('up', .2 + i * .1, t(206, y, s, 14, 700) + sk(206, y + 13, 118, LINE, 8)) + '<g class="growx" style="--d:' + (.5 + i * .4) + 's;--t:.45s">' + sk(206, y + 13, [118, 118, 50][i], i < 2 ? OK : C, 8) + '</g>' + (i < 2 ? tick(344, y + 8, .95 + i * .4, OK, 10) : a('pop', 1.6, dot(344, y + 8, 5, WARN)));
      });
      return o;
    },
  };
});

/* ---- assets/js/case-art.js ---- */
/* Case-study drawings.
   CapArt.scene('status|Sent,Testing,Ready')  one animated scene per capability (400 x 280)
   CapArt.icon('status')                      its small list icon
   EngArt.glyph('Hosted on AWS')              one line drawing per engineering highlight (132 x 84)
   Motion classes live in assets/css/case-study/motion.css. Every element rests in its final state, so with
   reduced motion the finished drawing is simply shown. --d is the delay in seconds. */
JB.module('caseArt.CapArt', (JB) => {
  var S = {
    ...JB.require('caseArt.parts.CaseArtScenesWork'),
    ...JB.require('caseArt.parts.CaseArtScenesChecks'),
    ...JB.require('caseArt.parts.CaseArtScenesPeople'),
    ...JB.require('caseArt.parts.CaseArtScenesNumbers'),
    ...JB.require('caseArt.parts.CaseArtScenesDaily'),
  };

  var ICON = { checklist: 'list-check', mapping: 'shuffle', scatter: 'magnifying-glass-chart', docscan: 'file-circle-check', sampling: 'braille', flow: 'arrows-turn-to-dots', signature: 'signature', request: 'comments', report: 'file-lines', idcheck: 'id-card', screening: 'user-shield', match: 'code-compare', gauge: 'gauge-high', alert: 'triangle-exclamation', monitor: 'heart-pulse', slots: 'folder-open', stages: 'user-check', dashboard: 'table-columns', library: 'folder', chart: 'chart-column', community: 'circle-nodes', status: 'bell', share: 'user-lock', glucose: 'chart-line', invoice: 'receipt', kanban: 'arrow-right-arrow-left', roles: 'key', layout: 'object-group', qr: 'qrcode', subs: 'toggle-on', brand: 'swatchbook', gallery: 'images', responsive: 'laptop-code', reminder: 'pills', bands: 'weight-scale', courses: 'book-open', progress: 'chart-pie' };

  function parse(s) { var p = String(s || '').split('|'); return { k: S[p[0]] ? p[0] : 'checklist', p: p.slice(1) }; }
  return {
    keys: Object.keys(S),
    has: function (s) { return !!S[String(s || '').split('|')[0]]; },
    icon: function (s) { return 'fa-' + (ICON[parse(s).k] || 'check'); },
    scene: function (s) { var q = parse(s); return '<svg class="ca" viewBox="0 0 400 280" aria-hidden="true" focusable="false">' + S[q.k](q.p) + '</svg>'; }
  };
});

/* ---- assets/js/eng-art.js ---- */
/* Line drawings of the engineering highlights: EngArt.glyph(text) picks one by what the text mentions. */
JB.module('caseArt.EngArt', () => {
  /* line drawings: .l = quiet line, .k = accent line, .f = soft fill, .b = accent fill */
  function p(c, d, delay, dur) { return '<path class="' + c + ' draw" pathLength="1" style="--d:' + (delay || 0) + 's;--t:' + (dur || .6) + 's" d="' + d + '"/>'; }

  function g(c, d, inner, st) { return '<g class="' + c + '" style="--d:' + d + 's' + (st ? ';' + st : '') + '">' + inner + '</g>'; }

  function c(cls, x, y, r) { return '<circle class="' + cls + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }

  function run(path, d, t) { return '<circle class="b run" r="3.500" style="offset-path:path(\'' + path + '\');--d:' + d + 's;--t:' + (t || 1) + 's"/>'; }

  function box(x, y, w, h, r) { return 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'v' + (h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1-' + r + ' ' + r + 'h-' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1-' + r + '-' + r + 'v-' + (h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + '-' + r + 'z'; }

  function db(x, y, cl, d) { return p(cl, 'M' + x + ' ' + (y + 6) + 'c0-8 32-8 32 0s-32 8-32 0v30c0 8 32 8 32 0v-30M' + x + ' ' + (y + 21) + 'c0 8 32 8 32 0', d, .7); }
  var G = {
    shield: function () { return p('l', 'M66 6l30 11v22c0 20-13 31-30 39-17-8-30-19-30-39V17z', 0, .9) + '<path class="f fade" style="--d:.5s" d="M66 16l21 8v15c0 14-9 22-21 28z"/>' + p('k', 'M53 41l9 10 18-20', .8, .4) + g('ring', 1.1, p('k', 'M66 6l30 11v22c0 20-13 31-30 39-17-8-30-19-30-39V17z')); },
    vpc: function () { return p('l dash', box(8, 6, 116, 72, 12), 0) + p('l', box(26, 20, 80, 44, 9), .25, .7) + p('k', box(48, 31, 36, 22, 5), .6, .5) + g('pop', 1, c('b', 57, 42, 2.8)) + g('pop', 1.1, c('b', 66, 42, 2.8)) + run('M0 42H48', 1, .7); },
    lock: function () { return p('l', 'M6 42h30M96 42h30', 0) + run('M6 42H40', .5, .6) + run('M92 42H126', 1.4, .6) + p('l', box(42, 36, 48, 38, 8), .1, .7) + '<g class="shackle" style="--d:.9s"><path class="k" d="M51 36V25a15 15 0 0 1 30 0v11"/></g>' + g('pop', .7, c('b', 66, 52, 4)) + p('k', 'M66 56v8', .8, .2); },
    database: function () { return db(10, 20, 'l', 0) + db(50, 20, 'k', .2) + db(90, 20, 'l', .4) + run('M66 14C66 2 26 2 26 14', 1, .6) + run('M66 14C66 2 106 2 106 14', 1.2, .6) + p('l dash', 'M66 14C66 2 26 2 26 14M66 14c0-12 40-12 40 0', .6); },
    ai: function () { var o = '', L = [[20, 20], [20, 42], [20, 64]], M = [[66, 12], [66, 32], [66, 52], [66, 72]]; L.forEach(function (a, i) { M.forEach(function (b, j) { o += p((i + j) % 3 ? 'l' : 'k', 'M' + a + 'L' + b, .1 + (i + j) * .05, .4); }); }); M.forEach(function (b, j) { o += p(j % 2 ? 'k' : 'l', 'M' + b + 'L112 42', .5 + j * .07, .4); }); return o + L.map(function (a, i) { return g('pop', i * .06, c('n', a[0], a[1], 5)); }).join('') + M.map(function (a, i) { return g('pop', .3 + i * .06, c('n', a[0], a[1], 5)); }).join('') + run('M20 42L66 32L112 42', .9, .8) + g('pop', .9, c('b', 112, 42, 9)); },
    pipeline: function () { var o = p('l', 'M10 42H122', 0, .8); [22, 51, 80, 109].forEach(function (x, i) { o += g('pop', .3 + i * .3, c('n', x, 42, 11) + '<path class="k" d="M' + (x - 4.5) + ' 42l3.500 3.700 6-7"/>'); }); return o + p('l dash', 'M36.500 42c0-24 29-24 29 0M65.500 42c0 24 29 24 29 0', .5) + run('M10 42H122', .3, 1.4); },
    stack: function () { return [0, 1, 2, 3].map(function (i) { var y = 60 - i * 14; return g('drop', i * .18, '<path class="' + (i === 3 ? 'k' : 'l') + ' solid" d="M66 ' + (y - 14) + 'l40 14-40 14-40-14z"/>'); }).join('') + run('M66 60V18', 1, .7); },
    cloud: function () { return p('l', 'M40 60a17 17 0 0 1-3-33 25 25 0 0 1 48-5 19.500 19.500 0 0 1 7 38z', 0, 1) + g('up', .7, '<path class="k" d="M66 72V38M55 48l11-11 11 11"/>') + g('pop', 1.2, c('b', 106, 20, 3.5)); },
    plug: function () { return p('l', box(6, 26, 38, 32, 8), 0) + p('l', box(88, 26, 38, 32, 8), .15) + g('left', .6, '<path class="k" d="M44 42h14M58 32h6v20h-6z"/>') + g('right', .6, '<path class="k" d="M88 42H74M66 34h8v16h-8M66 38h-2M66 46h-2"/>') + g('pop', .9, c('b', 25, 42, 4)) + g('pop', 1, c('b', 107, 42, 4)) + run('M25 42H107', 1.1, .8); },
    monitor: function () { return p('l', 'M66 8a34 34 0 1 1-30 18', 0, .9) + p('l', 'M34 14v13h13', .7, .3) + p('k', 'M40 44h12l6-14 9 26 7-17 4 5h14', .6, .9) + g('pop', 1.4, c('b', 104, 16, 5)) + g('ring', 1.5, c('k', 104, 16, 9)); },
    credits: function () { return [0, 1, 2, 3].map(function (i) { return g('drop', i * .13, '<path class="l solid" d="M14 ' + (60 - i * 12) + 'c0-9 40-9 40 0v7c0 9-40 9-40 0z"/><path class="l" d="M14 ' + (60 - i * 12) + 'c0 9 40 9 40 0"/>'); }).join('') + p('l', 'M72 20h46M72 36h46M72 52h46M72 68h46', .4, .5) + [20, 36, 52, 68].map(function (y, i) { return '<path class="k growx" style="--d:' + (.7 + i * .15) + 's;--t:.4s" d="M72 ' + y + 'h' + [34, 22, 40, 28][i] + '"/>'; }).join(''); },
    document: function () { return p('l', 'M40 6h34l18 18v54H40zM74 6v18h18', 0, .9) + p('k', 'M50 38h30M50 48h30', .6, .5) + p('l', 'M50 58h18', .9, .3) + g('up', 1, '<path class="k" d="M104 50v18M97 61l7 8 7-8"/>'); },
    workflow: function () { return p('l', 'M34 22h30a8 8 0 0 1 8 8v24a8 8 0 0 0 8 8h18', .2, .8) + p('l', box(8, 10, 26, 24, 7), 0) + g('pop', .55, '<path class="n k" d="M72 29l13 13-13 13-13-13z"/>') + p('k', box(98, 50, 26, 24, 7), .8, .5) + p('k', 'M105 62l4 4 8-9', 1.2, .3) + run('M34 22H64A8 8 0 0 1 72 30V54A8 8 0 0 0 80 62H98', .8, 1); },
    design: function () { return p('l', 'M14 66C34 66 40 18 66 18s32 48 52 48', .1, .9) + p('k', 'M30 18h72', .6, .4) + g('pop', .5, '<rect class="n k" x="61" y="13" width="10" height="10" rx="2"/>') + g('pop', .7, c('b', 30, 18, 4)) + g('pop', .8, c('b', 102, 18, 4)) + g('pop', .2, '<rect class="n" x="9" y="61" width="10" height="10" rx="2"/>') + g('pop', .9, '<rect class="n" x="113" y="61" width="10" height="10" rx="2"/>') + run('M14 66C34 66 40 18 66 18S98 66 118 66', 1, 1.1); },
    realtime: function () { return p('l', box(6, 22, 34, 40, 8), 0) + p('l', box(92, 22, 34, 40, 8), .1) + g('pop', .3, c('b', 23, 42, 5)) + g('pop', .4, c('b', 109, 42, 5)) + p('k', 'M40 36C56 20 76 20 92 36', .5, .5) + p('k', 'M92 48C76 64 56 64 40 48', .8, .5) + run('M40 36C56 20 76 20 92 36', .9, .6) + run('M92 48C76 64 56 64 40 48', 1.3, .6); },
    cache: function () { return p('l dash', 'M8 42h34M90 42h34', 0) + p('l', box(42, 14, 48, 56, 12), .1, .8) + '<path class="b pop" style="--d:.7s" d="M69 24L54 45h10l-2 15 16-22H67z"/>' + run('M8 42H42', .6, .35) + run('M42 42H8', 1.1, .35); },
    balance: function () { return p('l', 'M8 42h34', 0, .3) + p('k', box(42, 30, 26, 24, 7), .15, .5) + [14, 42, 70].map(function (y, i) { return p('l', 'M68 42C84 42 80 ' + y + ' 96 ' + y, .5 + i * .1, .4) + p('l', box(96, y - 8, 28, 16, 5), .7 + i * .1, .4) + run('M8 42H68C84 42 80 ' + y + ' 96 ' + y, 1 + i * .28, .7); }).join(''); },
    mobile: function () { return p('l', box(16, 8, 38, 68, 9), 0, .8) + p('l', box(78, 8, 38, 68, 9), .15, .8) + p('l', 'M30 15h10M92 15h10', .7, .2) + g('pop', .7, '<rect class="f" x="23" y="24" width="24" height="18" rx="4"/>') + g('pop', .8, '<rect class="f" x="85" y="24" width="24" height="18" rx="4"/>') + p('k', 'M24 52h22M86 52h22M24 60h14M86 60h14', 1, .4) + p('k', 'M58 38l-3 4 3 4M74 38l3 4-3 4M63 42h6', .5, .4); },
    insight: function () { return p('l', 'M14 72h104', 0, .4) + [[24, 26], [46, 44], [68, 34], [90, 56]].map(function (b, i) { return '<rect class="' + (i === 3 ? 'b' : 'f') + ' growy" style="--d:' + (.3 + i * .14) + 's" x="' + b[0] + '" y="' + (72 - b[1]) + '" width="15" height="' + b[1] + '" rx="4"/>'; }).join('') + p('k', 'M20 40c16 0 18-20 34-20s18 10 32 4', .8, .7) + g('ring', 1.3, c('k', 97, 16, 9)); },
    access: function () { return [16, 42, 68].map(function (y, i) { var on = i !== 1; return g('pop', i * .1, c('n', 18, y, 8) + c(on ? 'b' : 'q', 18, y, 3)) + p(on ? 'k' : 'l', 'M28 ' + y + (on ? 'H88' : 'H56'), .4 + i * .2, .4) + (on ? run('M28 ' + y + 'H88', .8 + i * .2, .6) : p('l', 'M60 36l10 12M70 36L60 48', .8, .3)) + p('l', box(90, y - 9, 30, 18, 5), .2 + i * .1, .5); }).join(''); },
    scan: function () { return p('k', 'M36 24V10h14M82 10h14v14M96 60v14H82M50 74H36V60', 0, .6) + g('fade', .4, '<path class="q" d="M46 20h14v14H46zM72 20h14v14H72zM46 50h14v14H46zM72 50h6v6h-6zM80 58h6v6h-6zM64 38h6v6h-6zM74 40h10v4H74z"/>') + '<g class="scan" style="--d:.6s;--dy:52px"><path class="k" d="M30 16h72"/></g>'; },
    cubes: function () { function q(x, y, d, k) { return g('drop', d, '<path class="' + (k ? 'k' : 'l') + ' solid" d="M' + x + ' ' + y + 'l17-9 17 9v18l-17 9-17-9z"/><path class="' + (k ? 'k' : 'l') + '" d="M' + x + ' ' + y + 'l17 9 17-9M' + (x + 17) + ' ' + (y + 9) + 'v18"/>'); } return q(26, 46, 0) + q(72, 46, .18) + q(49, 17, .4, 1); },
    card: function () { return p('l', box(16, 16, 78, 52, 9), 0, .9) + p('k', 'M16 34h78', .5, .4) + p('l', 'M26 54h20', .8, .3) + g('pop', .9, c('n', 98, 56, 17)) + p('k', 'M90 56l6 6 11-12', 1.2, .4) + g('ring', 1.4, c('k', 98, 56, 17)); },
    reminder: function () { return p('l', 'M66 14a30 30 0 1 0 .1 0', 0, .9) + p('k', 'M66 26v18l12 8', .7, .5) + p('l', 'M40 12L28 22M92 12l12 10', .5, .3) + g('pop', 1.1, c('b', 66, 44, 3.5)) + g('ring', 1.3, c('k', 66, 44, 30)); },
    list: function () { return [18, 42, 66].map(function (y, i) { return p('l', box(14, y - 8, 16, 16, 5), i * .12, .4) + p('k', 'M18 ' + y + 'l3 3 6-6', .6 + i * .3, .3) + p('l', 'M42 ' + y + 'h' + [74, 56, 66][i], .2 + i * .12, .5); }).join(''); },
    share: function () { return p('l', 'M34 42L94 18M34 42L94 66', .2, .6) + g('pop', 0, c('n', 28, 42, 12) + c('b', 28, 42, 4)) + g('pop', .6, c('n', 100, 16, 10)) + g('pop', .75, c('n', 100, 68, 10)) + run('M28 42L100 16', .8, .7) + run('M28 42L100 68', 1.1, .7); },
    archive: function () { return p('l', box(18, 14, 96, 18, 5), 0, .6) + p('l', 'M26 32v32a7 7 0 0 0 7 7h66a7 7 0 0 0 7-7V32', .25, .7) + g('pop', .8, '<rect class="n k" x="54" y="45" width="24" height="18" rx="4"/>') + p('k', 'M59 45v-4a7 7 0 0 1 14 0v4', 1, .3); },
    tenants: function () { return [8, 50, 92].map(function (x, i) { return p('l', box(x, 14, 32, 40, 6), i * .15, .6) + g('pop', .5 + i * .12, c(i === 1 ? 'b' : 'q', x + 16, 30, 5)) + p('l', 'M' + (x + 9) + ' 44h14', .6, .3) + p('k', 'M' + (x + 16) + ' 54v18', .8 + i * .1, .3); }).join('') + p('l', 'M8 72h116', .4, .6); },
    browser: function () { return p('l', box(12, 10, 108, 64, 9), 0, .9) + p('l', 'M12 28h108', .4, .4) + g('pop', .5, c('b', 23, 19, 2.6)) + g('pop', .6, c('q', 32, 19, 2.6)) + p('k', 'M46 42l-10 9 10 9M86 42l10 9-10 9M72 38l-12 26', .7, .7); },
    layout: function () { return p('l', box(8, 12, 72, 50, 7), 0, .8) + p('l', box(70, 26, 34, 46, 6), .3, .6) + p('l', box(100, 40, 22, 36, 5), .55, .5) + '<rect class="f fade" style="--d:.6s" x="16" y="20" width="46" height="13" rx="3"/>' + p('k', 'M16 42h24M16 50h16M78 38h18M106 52h10', .8, .4); }
  };
  var RULES = [[/payment/i, 'card'], [/remind/i, 'reminder'], [/multi-tenant/i, 'tenants'], [/archived|kept in one record/i, 'archive'], [/sharing/i, 'share'], [/one-time code/i, 'lock'], [/logins|policies|single actions/i, 'access'], [/xcode/i, 'pipeline'], [/insight|totals|side by side|visual reports/i, 'insight'], [/modules and topics|statuses|requests reviewed/i, 'list'], [/lab report status|report status|ticket status/i, 'realtime'], [/route 53/i, 'balance'], [/quickbooks/i, 'plug'], [/scoring/i, 'credits'], [/angular|handlebars|ant design|html5|web address/i, 'browser'], [/print layouts|tabbed layout|page structure/i, 'layout'], [/free for students/i, 'workflow'], [/iso 27001|soc 2|certif/i, 'shield'], [/vpc|firewall/i, 'vpc'], [/\btls\b|encrypt|multi-factor/i, 'lock'], [/devsecops|pipeline|deploy|release/i, 'pipeline'], [/haproxy|load balanc/i, 'balance'], [/webrtc|real-time|realtime|socket/i, 'realtime'], [/kubernetes|container|docker/i, 'cubes'], [/react native|ios and android/i, 'mobile'], [/qr/i, 'scan'], [/role-based|access control/i, 'access'], [/mern|j2ee|services alongside|spring/i, 'stack'], [/cluster|mongo|mysql|mariadb|sql/i, 'database'], [/redis|cach/i, 'cache'], [/gateway|integration/i, 'plug'], [/visual|insight/i, 'insight'], [/\bai\b/i, 'ai'], [/monitor|alerts/i, 'monitor'], [/credit/i, 'credits'], [/pdf|report|document/i, 'document'], [/sketch|zeplin|after effects|illustrator|photoshop|brand/i, 'design'], [/responsive|bootstrap/i, 'layout'], [/workflow|stage/i, 'workflow'], [/hosted|hosting|cloud|aws/i, 'cloud']];
  // left edge of each drawing, so it lines up with the text below it
  var X = { shield: 35, vpc: 7, lock: 5, database: 9, ai: 14, pipeline: 9, stack: 25, cloud: 19, plug: 5, monitor: 30, credits: 13, document: 39, workflow: 7, design: 8, realtime: 5, cache: 7, balance: 7, mobile: 15, insight: 13, access: 9, scan: 29, cubes: 25, layout: 7, card: 15, reminder: 27, list: 13, share: 15, archive: 17, tenants: 7, browser: 11 };

  function pick(s) { for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(s)) return RULES[i][1]; return 'workflow'; }
  return { keys: Object.keys(G), pick: pick, glyph: function (s) { var k = pick(s); return '<svg class="eg" viewBox="' + X[k] + ' 0 132 84" aria-hidden="true" focusable="false">' + G[k]() + '</svg>'; } };
});

/* ---- assets/js/case-sections/kit.js ---- */
/** Shared by the parts of case-sections.js. */
JB.module('caseArt.parts.CaseSectionsKit', () => {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 700px)');
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var now = { st: null, seen: null }; // the case study on screen

  return { reduce, phone, $, $$, now };
});

/* ---- assets/js/case-sections/markup.js ---- */
/** Markup of both sections. */
JB.module('caseArt.parts.CaseSectionsMarkup', (JB) => {
  const CapArt = JB.require('caseArt.CapArt');
  const EngArt = JB.require('caseArt.EngArt');

  // dark ink on light brand colours, white on the rest
  function ink(hex) { var n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) > 150 ? '#11111c' : '#fff'; }

  function caps(p, esc) {
    return '<div class="cs-find"><i class="fa-solid fa-magnifying-glass"></i><input id="cs-q" type="search" placeholder="Find within this case study…" aria-label="Find within this case study" autocomplete="off"><span class="cs-cnt" id="cs-cnt" role="status"><kbd>/</kbd></span></div>' +
      '<div class="cx ' + (p.features.length > 6 ? 'many' : 'few') + '" id="cs-capgrid" style="--pc:' + p.color + ';--pk:' + ink(p.color) + '"><div class="cx-nav"><div class="cx-ind still" aria-hidden="true"><b></b></div><ul class="cx-list">' +
      p.features.map(function (f, i) { return '<li class="cs-cap" data-art="' + esc(f[2] || '') + '"><button type="button" class="cx-row" aria-expanded="' + !i + '" aria-controls="cx-stage"><span class="cx-ic"><i class="fa-solid ' + CapArt.icon(f[2]) + '"></i></span><span class="cx-tx"><span class="t">' + esc(f[0]) + '</span><span class="d">' + esc(f[1]) + '</span></span></button></li>'; }).join('') +
      '</ul></div><div class="cx-stage" id="cx-stage"><div class="cx-art"></div><p class="cx-cap" aria-hidden="true"></p><div class="cx-ctl"><button type="button" class="rp" aria-label="Replay the drawing" title="Replay"><i class="fa-solid fa-rotate-left"></i></button><button type="button" class="pp" aria-label="Pause the tour" title="Pause"><i class="fa-solid fa-pause"></i></button></div></div></div>' +
      '<p class="cs-none" id="cs-none" hidden>No capability matches that search.</p>';
  }

  function eng(p, esc, tech) {
    return '<ul class="ex" id="cs-enggrid">' + p.engineering.map(function (s) {
      var chips = tech.find(s).map(function (n) { return '<button type="button" data-tech="' + esc(n) + '" aria-label="Projects using ' + esc(n) + '" title="' + esc(n) + '">' + tech.icon(n) + '</button>'; }).join('');
      return '<li class="ex-i"><div class="ex-top">' + EngArt.glyph(s) + (chips ? '<div class="ex-t">' + chips + '</div>' : '') + '</div><p class="t">' + esc(s) + '</p></li>';
    }).join('') + '</ul>';
  }

  return { caps, eng };
});

/* ---- assets/js/case-sections/find.js ---- */
/** Finding within a case study. */
JB.module('caseArt.parts.CaseSectionsFind', (JB) => {
  const { $$ } = JB.require('caseArt.parts.CaseSectionsKit');

  /* ----- find ----- */
  function mark(el, q) { var t = el.dataset.raw || (el.dataset.raw = el.textContent), x = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }; el.innerHTML = q ? t.split(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig')).map(function (s, i) { return i % 2 ? '<mark>' + x(s) + '</mark>' : x(s); }).join('') : x(t); }

  function filter(sel, root, q) { var n = 0; $$(sel, root).forEach(function (r) { var tx = $$('.t,.d', r).filter(function (x) { return !x.closest('.cx-stage'); }), ok = !q || tx.some(function (x) { return (x.dataset.raw || x.textContent).toLowerCase().indexOf(q.toLowerCase()) > -1; }); r.hidden = !ok; if (ok) n++; tx.forEach(function (x) { mark(x, ok ? q : ''); }); }); return n; }

  return { filter };
});

/* ---- assets/js/case-sections/capabilities.js ---- */
/** The capabilities explorer: its list, stage and tour. */
JB.module('caseArt.parts.CaseSectionsCapabilities', (JB) => {
  const CapArt = JB.require('caseArt.CapArt');
  const { $$, now, $, reduce, phone } = JB.require('caseArt.parts.CaseSectionsKit');

  /* ----- capabilities ----- */
  function rows() { return $$('.cs-cap', now.st.cx).filter(function (r) { return !r.hidden; }); }

  function indicator(jump) {
    if (!now.st.cur) return; var b = $('.cx-row', now.st.cur), ind = now.st.ind, list = $('.cx-list', now.st.cx);
    ind.classList.toggle('still', !!jump);
    ind.style.height = b.offsetHeight + 'px'; ind.style.transform = 'translateY(' + (list.offsetTop + now.st.cur.offsetTop + b.offsetTop - (b.offsetParent === now.st.cur ? 0 : now.st.cur.offsetTop)) + 'px)';
    if (jump) requestAnimationFrame(function () { requestAnimationFrame(function () { ind.classList.remove('still'); }); });
  }

  function clock() { var b = $('b', now.st.ind); b.classList.remove('run'); void b.offsetWidth; if (now.st.auto) b.classList.add('run'); }

  function paint() {
    var box = $('.cx-art', now.st.cx), old = $('svg:not(.out)', box), d = $('.d', now.st.cur), cap = $('.cx-cap', now.st.cx);
    $$('svg.out', box).forEach(function (n) { n.remove(); });
    if (old) { if (reduce.matches) old.remove(); else { old.classList.remove('play'); old.classList.add('out'); setTimeout(function () { old.remove(); }, 230); } }
    box.insertAdjacentHTML('beforeend', CapArt.scene(now.st.cur.dataset.art));
    var svg = box.lastElementChild;
    if (now.st.live) svg.classList.add('play'); else { svg.style.opacity = 0; now.st.wait = svg; }
    cap.innerHTML = d.innerHTML; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
  }

  function show(row, jump) {
    if (!row || row === now.st.cur) return;
    now.st.cur = row;
    $$('.cx-row', now.st.cx).forEach(function (b) { b.setAttribute('aria-expanded', b.parentNode === row); });
    if (phone.matches) row.appendChild(now.st.stage);
    paint(); indicator(jump); clock();
  }

  function auto(on) {
    now.st.auto = on && !reduce.matches && !phone.matches; now.st.cx.classList.toggle('auto', now.st.auto);
    var b = $('.pp', now.st.cx); b.innerHTML = '<i class="fa-solid fa-' + (now.st.auto ? 'pause' : 'play') + '"></i>'; b.title = now.st.auto ? 'Pause' : 'Play'; b.setAttribute('aria-label', now.st.auto ? 'Pause the tour' : 'Play the tour');
    clock();
  }

  function next(step) { var r = rows(), i = r.indexOf(now.st.cur); show(r[(i + step + r.length) % r.length]); }

  function layout() {
    if (!now.st) return;
    if (phone.matches) { if (now.st.cur && now.st.stage.parentNode !== now.st.cur) now.st.cur.appendChild(now.st.stage); if (now.st.auto) auto(false); } else if (now.st.stage.parentNode !== now.st.cx) now.st.cx.appendChild(now.st.stage);
    indicator(true);
  }

  return { rows, indicator, clock, paint, show, auto, next, layout };
});

/* ---- assets/js/case-sections/highlights.js ---- */
/** Engineering highlights. */
JB.module('caseArt.parts.CaseSectionsHighlights', (JB) => {
  const { $$, now, $, reduce } = JB.require('caseArt.parts.CaseSectionsKit');

  /* ----- engineering ----- */
  function tile() { var v = $$('.ex-i', now.st.ex).filter(function (l) { return !l.hidden; }); $$('.ex-i', now.st.ex).forEach(function (l) { l.classList.toggle('wide', v.length % 2 === 1 && l === v[0]); }); }

  function play(li) {
    if (reduce.matches || li.dataset.busy) return; li.dataset.busy = 1;
    var g = $('.eg', li); g.classList.remove('play'); void g.getBoundingClientRect(); g.classList.add('play');
    Promise.all(g.getAnimations({ subtree: true }).map(function (a) { return a.finished; })).catch(function () {}).then(function () { setTimeout(function () { delete li.dataset.busy; if (li.isConnected && li.matches(':hover') && matchMedia('(hover: hover)').matches) play(li); }, 900); });
  }

  function track(el) { el.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var b = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - b.left) + 'px'); el.style.setProperty('--my', (e.clientY - b.top) + 'px'); }); }

  return { tile, play, track };
});

/* ---- assets/js/case-sections.js ---- */
/* Case study: Capabilities explorer + Engineering highlights.
   caps(p, esc) and eng(p, esc, tech) return markup; mount(scroller) wires them up after it is in the page. */
JB.module('caseArt.CaseSections', (JB) => {
  const { $$, now, $, phone } = JB.require('caseArt.parts.CaseSectionsKit');
  const { rows, indicator, show, auto, layout, clock, paint, next } = JB.require('caseArt.parts.CaseSectionsCapabilities');
  const { tile, play, track } = JB.require('caseArt.parts.CaseSectionsHighlights');
  const { filter } = JB.require('caseArt.parts.CaseSectionsFind');
  const { caps, eng } = JB.require('caseArt.parts.CaseSectionsMarkup');

  function find(q) {
    if (q && now.st.auto) auto(false);
    var a = filter('.cs-cap', now.st.cx, q), b = filter('.ex-i', now.st.ex, q);
    now.st.cx.hidden = !a; $('#cs-none').hidden = !!a; $('#cs-eng').hidden = !b; tile();
    $('#cs-cnt').innerHTML = q ? (a + b) + (a + b === 1 ? ' match' : ' matches') : '<kbd>/</kbd>';
    if (a) { if (now.st.cur.hidden) show(rows()[0], true); else { $('.cx-cap', now.st.cx).innerHTML = $('.d', now.st.cur).innerHTML; indicator(true); } }
  }

  function unmount() { if (now.seen) now.seen.disconnect(); if (now.st) { if (now.st.ro) now.st.ro.disconnect(); phone.removeEventListener('change', layout); } now.st = now.seen = null; }

  function mount(root) {
    unmount();
    var cx = $('#cs-capgrid'), ex = $('#cs-enggrid'); if (!cx || !ex) return;
    now.st = { cx: cx, ex: ex, stage: $('.cx-stage', cx), ind: $('.cx-ind', cx), cur: null, live: false, auto: false };
    tile(); show($('.cs-cap', cx), true); auto(true);
    now.seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.target.classList.contains('ex-i')) { if (e.isIntersecting && !e.target.classList.contains('in')) { var li = e.target, i = $$('.ex-i', ex).indexOf(li) % 2; li.classList.add('in'); setTimeout(function () { play(li); }, 120 + i * 140); } return; }
        now.st.live = e.isIntersecting; cx.classList.toggle('live', now.st.live);
        if (now.st.live && now.st.wait) { now.st.wait.style.opacity = ''; if (now.st.wait.isConnected) now.st.wait.classList.add('play'); now.st.wait = null; }
      });
    }, { root: root, threshold: .35 });
    now.seen.observe(now.st.stage); $$('.ex-i', ex).forEach(function (l) { now.seen.observe(l); });
    now.st.ro = new ResizeObserver(layout); now.st.ro.observe($('.cx-list', cx));
    phone.addEventListener('change', layout);

    $('b', now.st.ind).addEventListener('animationend', function () { if (now.st && now.st.auto) next(1); });
    cx.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') cx.classList.add('hold'); });
    cx.addEventListener('pointerleave', function () { cx.classList.remove('hold'); });
    cx.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.rp')) { paint(); clock(); return; }
      if (t.closest('.pp')) { cx.classList.remove('hold'); auto(!now.st.auto); return; }
      var b = t.closest('.cx-row'); if (!b) return;
      if (now.st.auto) auto(false);
      if (b.parentNode === now.st.cur) { paint(); return; }
      var y = b.getBoundingClientRect().top; show(b.parentNode);
      if (phone.matches) root.scrollTo({ top: root.scrollTop + b.getBoundingClientRect().top - y, behavior: 'instant' }); // keep the tapped row under the finger
    });
    cx.addEventListener('keydown', function (e) {
      if (!e.target.classList.contains('cx-row')) return; var r = rows(), i = r.indexOf(e.target.parentNode), k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: r.length - 1 }[e.key];
      if (k === undefined) return; e.preventDefault(); auto(false); var n = r[(k + r.length) % r.length]; show(n); $('.cx-row', n).focus();
    });
    $$('.ex-i', ex).forEach(function (l) { l.addEventListener('pointerenter', function () { if (l.classList.contains('in')) play(l); }); l.addEventListener('click', function () { play(l); }); });
    track(ex); track(now.st.stage);
  }
  return { caps: caps, eng: eng, mount: mount, unmount: unmount, find: find };
});
window.CaseSections = JB.require('caseArt.CaseSections');
