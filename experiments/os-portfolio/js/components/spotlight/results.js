/* Spotlight: the search and its results. */
function srIcon(it) {
  if (it.img) return '<span class="sr-icon"><img src="' + it.img + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></span>';
  if (it.glyph) return '<span class="sr-icon sr-folder">' + folderIcon(it.c1, it.c2, LAB_GLYPH[it.gid] || 'link') + '</span>';
  return '<span class="sr-icon sr-sym">' + (it.sym || '') + '</span>';
}

function safeCalc(q) {
  var expr = q.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/,/g, '');
  if (!/^[\d\s+\-*/().%]+$/.test(expr.replace(/\*\*/g, '*')) || !/[+\-*/%]/.test(expr.replace(/^\s*-/, '')) || !/\d/.test(expr)) return null;
  try {
    var v = Function('"use strict";return (' + expr + ')')();
    if (typeof v !== 'number' || !isFinite(v)) return null;
    return Math.round(v * 1e10) / 1e10;
  } catch (e) { return null; }
}

function spotlightSearch(raw) {
  if (!SPOT_INDEX) SPOT_INDEX = spotlightIndex();
  var q = (raw || '').toLowerCase().trim();
  var results = document.getElementById('spotlight-results');
  if (!results) return;
  var panel = document.querySelector('.spotlight-panel');
  spotlightItems = [];
  spotlightFocused = 0;
  var groups = [], order = {};
  var add = function (it) {
    if (!order.hasOwnProperty(it.group)) { order[it.group] = groups.length; groups.push({ title: it.group, items: [] }); }
    groups[order[it.group]].items.push(it);
  };

  var calc = q ? safeCalc(q) : null;
  if (calc !== null) add({ group: 'Calculator', name: String(calc), desc: raw.trim() + ' =', sym: '🧮', big: true, run: function () { copyText(String(calc), 'Result copied'); } });

  if (!q) {
    var ids = ['finder', 'notes', 'messages', 'safari'];
    SPOT_INDEX.forEach(function (it) { if (it.group === 'Applications' && ids.indexOf(it.name.toLowerCase()) > -1) add(Object.assign({}, it, { group: 'Suggestions' })); });
    SPOT_INDEX.filter(function (it) { return it.name === 'Download Resume' || it.name === 'Send an Email' || it.name === 'Switch to Dark Mode'; }).forEach(function (it) { add(Object.assign({}, it, { group: 'Suggestions' })); });
  } else {
    var terms = q.split(/\s+/);
    var scored = [];
    SPOT_INDEX.forEach(function (it) {
      var name = it.name.toLowerCase(), hay = (name + ' ' + (it.keys || '') + ' ' + it.desc).toLowerCase();
      if (!terms.every(function (t) { return hay.indexOf(t) > -1; })) return;
      var s = 0;
      if (name === q) s += 100;
      if (name.indexOf(q) === 0) s += 60;
      if (name.indexOf(q) > -1) s += 30;
      if (it.group === 'Applications') s += 12;
      if (it.group === 'Projects') s += 6;
      scored.push({ it: it, s: s });
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    scored.slice(0, 14).forEach(function (r) { add(r.it); });
  }

  var html = '';
  groups.forEach(function (g) {
    html += '<div class="sr-section"><div class="sr-section-title">' + g.title + '</div>';
    g.items.slice(0, 5).forEach(function (it) {
      var i = spotlightItems.length;
      spotlightItems.push(it.run);
      html += '<div class="sr-item' + (i === 0 ? ' focused' : '') + (it.big ? ' calc' : '') + '" data-idx="' + i + '" onclick="spotlightActivate(' + i + ')" onmousemove="spotlightHover(' + i + ')">' +
        srIcon(it) + '<div class="sr-text"><div class="sr-item-name">' + esc(it.name) + '</div><div class="sr-item-desc">' + esc(it.desc) + '</div></div>' +
        '<span class="sr-return">↩</span></div>';
    });
    html += '</div>';
  });
  if (!html) html = '<div class="sr-empty">No results for “' + esc(raw) + '”</div>';
  results.innerHTML = html;
  if (panel) panel.classList.toggle('has-results', !!html);
}
