/** Drawings that only the AI Agents course needs. Same 80 x 80 box and classes as course.art. */
(function (JB) {
  'use strict';
  var api = JB.module('pg.aiAgents.art', function (JB) {
    const art = JB.require('course.art');
    const robot = (x, c, s) => '<g transform="translate(' + x + ' ' + (76 - 76 * s) + ') scale(' + s + ')"><path class="line" d="M0 15V7"/><circle class="gold beacon" cx="0" cy="6" r="3.5"/><path class="' + c + '" d="M-19 76V58a10 10 0 0 1 10-10H9a10 10 0 0 1 10 10v18z"/><rect class="paper" x="-20" y="15" width="40" height="29" rx="10"/><g class="eyes"><circle class="ink" cx="-8" cy="29" r="3"/><circle class="ink" cx="8" cy="29" r="3"/></g><path class="line" d="M-5 37h10M-7 62H7"/></g>';
    art.add({
      helper: art.person(40, 'pink', 0.95),
      expert: art.person(40, 'gold', 1) + '<path class="line" d="M29 26a6 6 0 1 0 10 0M41 26a6 6 0 1 0 10 0M38 25h4"/>',
      robot: robot(40, 'blue', 1),
      bigrobot: robot(40, 'pink', 1.12),
      robots: robot(15, 'pink', 0.62) + robot(65, 'pink', 0.62) + robot(40, 'blue', 0.78),
      restaurant: '<rect class="paper" x="10" y="26" width="60" height="50" rx="3"/><path class="pink" d="M6 26l6-12h56l6 12z"/><rect class="deep" x="46" y="46" width="16" height="30" rx="2"/><path class="line" d="M20 38v8a4 4 0 0 0 8 0v-8M24 38v28M36 38c-4 4-4 12 0 14v14"/>',
      cloud: '<path class="paper" d="M20 58a14 14 0 0 1 1-28 20 20 0 0 1 38-3 15.500 15.500 0 0 1 1 31z"/><path class="line rain" d="M26 65l-3 8M40 65l-3 8M54 65l-3 8"/>',
      plane: '<path class="blue" d="M8 42l62-28-20 58-13-22z"/><path class="paper" d="M37 50l33-36-20 58z"/><path class="line" d="M37 50v18l8-10"/>',
      phones: [12, 40, 68].map((x, i) => '<rect class="paper" x="' + (x - 10) + '" y="' + (i === 1 ? 22 : 34) + '" width="20" height="' + (i === 1 ? 54 : 42) + '" rx="4"/><path class="line" d="M' + (x - 3) + ' ' + (i === 1 ? 69 : 70) + 'h6"/>').join(''),
      plug: '<path class="line" d="M40 76V60"/><path class="blue" d="M22 34h36v10a18 18 0 0 1-36 0z"/><path class="gold" d="M28 14h7v20h-7zM45 14h7v20h-7z"/>',
      mail: '<rect class="paper" x="8" y="26" width="64" height="50" rx="5"/><path class="line" d="M10 30l30 24 30-24M10 73l20-22M70 73L50 51"/><circle class="pink" cx="67" cy="26" r="7"/>',
      clipboard: '<rect class="blue" x="15" y="16" width="50" height="60" rx="6"/><rect class="paper" x="21" y="26" width="38" height="44" rx="2"/><rect class="gold" x="29" y="10" width="22" height="13" rx="4"/><path class="line" d="M27 38l4 4 6-8M43 39h10M27 56l4 4 6-8M43 57h10"/>',
      page: '<path class="paper" d="M16 8h34l16 16v52H16z"/><path class="blue" d="M50 8v16h16z"/><path class="line" d="M26 36h28M26 47h28M26 58h18"/>',
      room: '<rect class="paper" x="10" y="16" width="60" height="60" rx="4"/><path class="deep" d="M10 58h60v18H10z"/><path class="line" d="M18 58l5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6M10 16l30-10 30 10"/><rect class="gold" x="33" y="28" width="14" height="12" rx="2"/><path class="line" d="M36 28v-4a4 4 0 0 1 8 0v4"/>',
      house: '<rect class="paper" x="14" y="38" width="52" height="38" rx="2"/><path class="pink" d="M40 8L74 40H6z"/><rect class="blue" x="33" y="52" width="14" height="24" rx="2"/><rect class="gold" x="20" y="48" width="8" height="8"/><rect class="gold" x="52" y="48" width="8" height="8"/>',
      folder: '<path class="gold" d="M8 24a5 5 0 0 1 5-5h17l7 8h30a5 5 0 0 1 5 5v39a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z"/><path class="paper" d="M8 40h64v31a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z"/>',
    });
    return art;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
