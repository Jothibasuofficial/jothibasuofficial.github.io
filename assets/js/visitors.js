/**
 * Visitor count: free GoatCounter analytics (no cookies) plus the number in the footer.
 * Used by the home page, Labs, every playground and the macOS view.
 *
 * Dashboard: https://jothibasu.goatcounter.com
 * The number needs one setting there: "Allow adding visitor counts on your website".
 *
 * Shown in any  <span data-visitors hidden><i icon></i> <span></span></span>, which stays hidden
 * until there is a number. GoatCounter refreshes that number every few hours, not live.
 */
(function () {
  'use strict';
  var CODE = 'jothibasu';                         // https://<CODE>.goatcounter.com
  var HOST = 'jothibasuofficial.github.io';       // local previews and forks are not counted
  if (location.hostname !== HOST) return;

  var base = 'https://' + CODE + '.goatcounter.com/count';

  // GoatCounter's site total counts a person once per page. This one shared event is counted
  // once per visit, however many pages they open, so it is the real number of visitors.
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = base;
  s.onload = function () { window.goatcounter.count({ path: 'visitor', title: 'Site visitor', event: true }); };
  document.head.appendChild(s);

  var spots = document.querySelectorAll('[data-visitors]');
  if (!spots.length) return;
  fetch(base + 'er/visitor.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      spots.forEach(function (el) {
        el.querySelector('span').textContent = d.count + (d.count === '1' ? ' visitor' : ' visitors');
        el.hidden = false;
      });
    })
    .catch(function () { /* blocked, offline or not set up yet: the footer simply has no number */ });
})();
