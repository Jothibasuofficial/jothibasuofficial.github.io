/** course.art: small line drawings, one per kind of place. All stand on y = 76 of an 80 x 80 box. A course adds its own with add(). */
(function (JB) {
  'use strict';
  var api = JB.module('course.art', function () {
    const person = (x, c, s) => '<g transform="translate(' + x + ' ' + (76 - 76 * s) + ') scale(' + s + ')"><path class="' + c + '" d="M-20 76c0-19 7-33 20-33s20 14 20 33z"/><circle class="skin" cx="0" cy="27" r="13"/><path class="hair" d="M-13 27c0-20 26-20 26 0-5-7-19-9-26 0z"/></g>';
    const awning = (x, w, y, c) => { const n = 5, s = w / n; let o = ''; for (let i = 0; i < n; i++) o += '<path class="' + (i % 2 ? 'paper' : c) + '" d="M' + (x + i * s) + ' ' + y + 'h' + s + 'v10a' + s / 2 + ' 5 0 0 1 -' + s + ' 0z"/>'; return o; };
    const rack = [18, 37, 56].map((y) => '<rect class="paper" x="14" y="' + y + '" width="52" height="16" rx="4"/><path class="line" d="M21 ' + (y + 8) + 'h14"/><circle class="led" cx="50" cy="' + (y + 8) + '" r="2.5"/><circle class="led two" cx="58" cy="' + (y + 8) + '" r="2.5"/>').join('');
    const doors = '<g class="doors"><rect class="blue door left" x="14" y="12" width="26" height="60" rx="3"/><rect class="blue door right" x="40" y="12" width="26" height="60" rx="3"/></g><path class="line knob" d="M36 40v7M44 40v7"/>';
    const ART = {
      person: person(40, 'blue', 0.95),
      people: person(17, 'pink', 0.72) + person(63, 'pink', 0.72) + person(40, 'blue', 0.86),
      cupboard: '<path class="line" d="M18 72v4M62 72v4"/><rect class="deep" x="12" y="10" width="56" height="64" rx="5"/><path class="line" d="M14 32h52M14 53h52"/>' + doors,
      shelf: '<rect class="paper" x="12" y="14" width="56" height="62" rx="4"/><path class="line" d="M12 35h56M12 56h56"/><rect class="pink" x="18" y="22" width="13" height="13" rx="2"/><rect class="blue" x="35" y="26" width="9" height="9" rx="2"/><rect class="blue" x="46" y="42" width="15" height="14" rx="2"/><rect class="pink" x="20" y="64" width="20" height="12" rx="2"/>',
      bakery: '<rect class="paper" x="8" y="30" width="64" height="46" rx="3"/><rect class="deep" x="46" y="48" width="17" height="28" rx="2"/><rect class="deep" x="15" y="47" width="24" height="17" rx="2"/><path class="gold" d="M19 60c-2-9 18-9 16 0z"/>' + awning(5, 70, 24, 'pink') + '<path class="smoke" d="M58 20c-4-5 4-7 0-12"/>',
      shop: '<rect class="paper" x="14" y="38" width="52" height="38" rx="3"/><rect class="deep" x="44" y="52" width="14" height="24" rx="2"/><rect class="deep" x="21" y="53" width="17" height="12" rx="2"/>' + awning(11, 58, 32, 'blue'),
      oven: '<rect class="paper" x="10" y="20" width="60" height="56" rx="6"/><path class="deep" d="M20 68V52a20 20 0 0 1 40 0v16z"/><path class="gold flame" d="M40 46c9 8 9 20 0 22-9-2-9-14 0-22z"/><path class="smoke" d="M40 16c-4-5 4-6 0-11"/>',
      note: '<rect class="paper" x="18" y="16" width="44" height="60" rx="4"/><path class="line" d="M27 34h26M27 45h26M27 56h16"/><path class="line pinkline" d="M28 11v10M40 11v10M52 11v10"/>',
      book: '<path class="blue" d="M8 26c12-6 24-5 32 2v48c-8-7-20-8-32-2z"/><path class="paper" d="M72 26c-12-6-24-5-32 2v48c8-7 20-8 32-2z"/><path class="line" d="M48 40c5-3 11-4 17-2M48 51c5-3 11-4 17-2"/>',
      bank: '<path class="pink" d="M40 12L74 32H6z"/><rect class="paper" x="10" y="32" width="60" height="7"/><path class="line pillars" d="M18 42v24M33 42v24M47 42v24M62 42v24"/><rect class="paper" x="6" y="68" width="68" height="8" rx="2"/>',
      browser: '<rect class="paper" x="8" y="18" width="64" height="46" rx="5"/><path class="line" d="M8 29h64"/><circle class="pink" cx="15" cy="23.500" r="2"/><circle class="gold" cx="22" cy="23.500" r="2"/><rect class="blue" x="15" y="35" width="26" height="22" rx="2"/><path class="line" d="M48 38h17M48 46h17M48 54h10"/><path class="line" d="M2 72h76"/>',
      cache: '<path class="line" d="M28 14V8M40 14V8M52 14V8M28 76v-6M40 76v-6M52 76v-6"/><rect class="paper" x="12" y="14" width="56" height="56" rx="9"/><path class="gold bolt" d="M44 21L25 45h13l-3 18 20-25H42z"/>',
      cdn: '<circle class="paper" cx="40" cy="44" r="31"/><path class="line" d="M9 44h62M40 13c-20 18-20 44 0 62M40 13c20 18 20 44 0 62M15 27h50M15 61h50"/><circle class="pink pin" cx="27" cy="27" r="4"/><circle class="pink pin two" cx="55" cy="44" r="4"/><circle class="pink pin" cx="33" cy="61" r="4"/>',
      server: rack,
      db: '<path class="blue" d="M12 22v42c0 16 56 16 56 0V22z"/><ellipse class="paper" cx="40" cy="22" rx="28" ry="10"/><path class="line" d="M12 37c0 15 56 15 56 0M12 51c0 15 56 15 56 0"/>',
    };
    return { person, add: (more) => Object.assign(ART, more), svg: (name) => '<svg viewBox="0 0 80 80" aria-hidden="true" class="art-' + name + '">' + ART[name] + '</svg>', has: (name) => name in ART };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
