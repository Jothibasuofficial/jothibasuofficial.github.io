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
