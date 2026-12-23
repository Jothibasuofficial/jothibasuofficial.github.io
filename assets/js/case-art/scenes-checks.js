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
