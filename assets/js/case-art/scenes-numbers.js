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
