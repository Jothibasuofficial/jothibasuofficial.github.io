// ===== SPOTLIGHT SEARCH =====
// Indexes apps, projects, playgrounds, writing, skills, system actions — plus a calculator.
var spotlightOpen = false;
var spotlightFocused = 0;
var spotlightItems = [];

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

var SPOT_INDEX = null;

function openSpotlight(q) {
  var sl = document.getElementById('spotlight');
  if (!sl) return;
  closeControlCenter();
  closeAllMenus();
  sl.classList.add('open');
  spotlightOpen = true;
  var input = document.getElementById('spotlight-input');
  if (input) { input.value = q || ''; setTimeout(function () { input.focus(); }, 30); }
  spotlightSearch(q || '');
}

function closeSpotlight() {
  var sl = document.getElementById('spotlight');
  if (sl) sl.classList.remove('open');
  spotlightOpen = false;
  spotlightFocused = 0;
  spotlightItems = [];
}

function spotlightHover(i) {
  if (spotlightFocused === i) return;
  spotlightFocused = i;
  updateSpotlightFocus();
}

function spotlightActivate(idx) {
  var fn = spotlightItems[idx];
  closeSpotlight();
  if (fn) fn();
}

function updateSpotlightFocus() {
  var items = document.querySelectorAll('#spotlight-results .sr-item');
  items.forEach(function (it, i) {
    var on = i === spotlightFocused;
    it.classList.toggle('focused', on);
    if (on && it.scrollIntoView) it.scrollIntoView({ block: 'nearest' });
  });
}

function spotlightKeydown(e) {
  var n = spotlightItems.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); spotlightFocused = Math.min(spotlightFocused + 1, n - 1); updateSpotlightFocus(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); spotlightFocused = Math.max(spotlightFocused - 1, 0); updateSpotlightFocus(); }
  else if (e.key === 'Enter') { e.preventDefault(); if (n) spotlightActivate(spotlightFocused); }
  else if (e.key === 'Escape') { e.stopPropagation(); closeSpotlight(); }
}
