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
