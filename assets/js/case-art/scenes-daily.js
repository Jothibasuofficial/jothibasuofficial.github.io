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
