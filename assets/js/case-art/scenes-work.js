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
