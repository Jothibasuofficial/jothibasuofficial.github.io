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
