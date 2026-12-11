// ===== SPOTLIGHT SEARCH =====
// Indexes apps, projects, playgrounds, writing, skills, system actions — plus a calculator.
var spotlightOpen = false;
var spotlightFocused = 0;
var spotlightItems = [];

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function srIcon(it) {
  if (it.img) return '<span class="sr-icon"><img src="' + it.img + '" alt="" loading="lazy" onerror="this.style.display=\'none\'"></span>';
  if (it.glyph) return '<span class="sr-icon sr-glyph" style="background:linear-gradient(135deg,' + it.c1 + ',' + it.c2 + ')">' + it.glyph + '</span>';
  return '<span class="sr-icon sr-sym">' + (it.sym || '') + '</span>';
}

function spotlightIndex() {
  var idx = [];
  Object.keys(APPS).forEach(function (id) {
    if (id === 'textedit') return;
    var a = APPS[id];
    idx.push({ group: 'Applications', name: a.name, desc: 'Application', img: 'assets/images/macOS/' + a.icon, keys: a.name, run: function () { openOrFocusWindow(id); } });
  });
  PROJECTS.forEach(function (p) {
    idx.push({ group: 'Projects', name: p.name, desc: p.category + ' · ' + p.kind, img: p.thumb, keys: [p.name, p.category, p.kind, p.role, p.domain, p.tech.join(' '), p.keywords.join(' ')].join(' '), run: function () { openOrFocusWindow('finder', { project: p.id }); } });
  });
  LABS.forEach(function (l) {
    idx.push({ group: 'Playgrounds', name: l.name, desc: l.topic + ' · Interactive playground', glyph: l.glyph, c1: l.c1, c2: l.c2, keys: [l.name, l.topic, l.desc].join(' '), run: function () { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace('/index.html', '') }); } });
  });
  ARTICLES.forEach(function (a) {
    idx.push({ group: 'Writing', name: a.title, desc: a.topic + ' · ' + a.source, img: a.cover, keys: [a.title, a.topic, a.desc].join(' '), run: function () { openOrFocusWindow('books', { article: a.id }); } });
  });
  TESTIMONIALS.forEach(function (t, i) {
    idx.push({ group: 'Messages', name: t.name, desc: t.role + ', ' + t.org, img: t.logo, keys: [t.name, t.org, t.role].join(' '), run: function () { openOrFocusWindow('messages', { chat: i }); } });
  });
  EXPERIENCE.forEach(function (x) {
    idx.push({ group: 'Notes', name: x.role + ' — ' + x.company, desc: x.period, img: x.logo, keys: [x.role, x.company].join(' '), run: function () { openOrFocusWindow('notes', { note: 'experience' }); } });
  });
  SKILLS.development.concat(SKILLS.design).forEach(function (s) {
    idx.push({ group: 'Skills', name: s[0], desc: 'Tools & technologies', img: skillIcon(s[1]), keys: s[0], run: function () { openOrFocusWindow('notes', { note: 'skills' }); } });
  });
  idx.push(
    { group: 'Actions', name: 'Switch to Dark Mode', desc: 'Appearance', sym: '🌙', keys: 'dark mode appearance theme night', run: function () { setThemePref('dark'); } },
    { group: 'Actions', name: 'Switch to Light Mode', desc: 'Appearance', sym: '☀️', keys: 'light mode appearance theme day', run: function () { setThemePref('light'); } },
    { group: 'Actions', name: 'Change Wallpaper', desc: 'System Settings', sym: '🖼️', keys: 'wallpaper background desktop', run: function () { handleAction('change-wallpaper'); } },
    { group: 'Actions', name: 'Download Resume', desc: 'PDF · Jothibasu_New.pdf', sym: '📄', keys: 'resume cv download pdf', run: function () { window.open(PERSON.resume, '_blank'); } },
    { group: 'Actions', name: 'Send an Email', desc: PERSON.email, sym: '✉️', keys: 'email contact hire mail message reach', run: function () { openOrFocusWindow('mail'); } },
    { group: 'Actions', name: 'Lock Screen', desc: 'System', sym: '🔒', keys: 'lock screen sleep', run: function () { openLockScreen(); } },
    { group: 'Actions', name: 'Switch to Classic View', desc: 'jothibasuofficial.github.io', sym: '🏠', keys: 'portfolio home main website', run: function () { goClassic(); } },
    { group: 'Actions', name: 'GitHub', desc: 'github.com/jothibasuofficial', sym: '🐙', keys: 'github code source', run: function () { window.open(PERSON.links.github, '_blank'); } },
    { group: 'Actions', name: 'GitHub (Smart Audit)', desc: 'github.com/jothibasu-smartaudit', sym: '🐙', keys: 'github work smart audit code source', run: function () { window.open(PERSON.links.githubWork, '_blank'); } },
    { group: 'Actions', name: 'LinkedIn', desc: 'linkedin.com/in/jothibasuofficial', sym: '💼', keys: 'linkedin network profile', run: function () { window.open(PERSON.links.linkedin, '_blank'); } }
  );
  return idx;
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
