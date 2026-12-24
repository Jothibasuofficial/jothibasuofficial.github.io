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
