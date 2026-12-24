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
