// ===== WINDOW MANAGER ENGINE =====
// Single-instance windows keyed by app id. Pointer-event drag, 8-way resize, edge snapping,
// dock-directed minimize, zoom, active-app tracking.
var windows = new Map();
var zTop = 100;
var activeApp = 'finder';
var MENUBAR_H = 28;

var APPS = {
  finder:   { name: 'Finder',          icon: 'finder.png',   w: 900,  h: 580, minW: 560, minH: 380, content: function () { return getFinderContent(); },   init: function (el, o) { initFinder(el, o); },   open: function (o) { finderOpen(o); } },
  safari:   { name: 'Safari',          icon: 'safari.png',   w: 1040, h: 660, minW: 560, minH: 400, content: function () { return getSafariContent(); },   init: function (el, o) { initSafari(el, o); },   open: function (o) { safariOpen(o); } },
  messages: { name: 'Messages',        icon: 'imessage.png', w: 880,  h: 600, minW: 600, minH: 420, content: function () { return getMessagesContent(); }, init: function (el, o) { initMessages(el, o); }, open: function (o) { messagesOpen(o); } },
  mail:     { name: 'Mail',            icon: 'mail.png',     w: 700,  h: 600, minW: 500, minH: 460, content: function () { return getMailContent(); },     init: function (el, o) { initMail(el, o); },     open: function (o) { mailOpen(o); } },
  notes:    { name: 'Notes',           icon: 'notes.png',    w: 940,  h: 640, minW: 600, minH: 400, content: function () { return getNotesContent(); },    init: function (el, o) { initNotes(el, o); },    open: function (o) { notesOpen(o); } },
  books:    { name: 'Books',           icon: 'learning.png', w: 940,  h: 640, minW: 600, minH: 400, content: function () { return getBooksContent(); },    init: function (el, o) { initBooks(el, o); },    open: function (o) { booksOpen(o); } },
  terminal: { name: 'Terminal',        icon: 'terminal.png', w: 740,  h: 480, minW: 420, minH: 240, content: function () { return getTerminalContent(); }, init: function (el, o) { initTerminal(el, o); }, open: function (o) { terminalOpen(o); } },
  settings: { name: 'System Settings', icon: 'setings.png',  w: 840,  h: 600, minW: 640, minH: 420, content: function () { return getSettingsContent(); }, init: function (el, o) { initSettings(el, o); }, open: function (o) { settingsOpen(o); } }
};
// Back-compat alias used by older call sites.
APPS.textedit = APPS.notes;

function isMobileViewport() { return window.innerWidth <= 768; }
function dockReserve() { return isMobileViewport() ? 84 : 104; }

function openOrFocusWindow(id, opts) {
  if (id === 'textedit') id = 'notes';
  if (id === 'contact') id = 'mail';
  var app = APPS[id];
  if (!app) return null;
  var w = windows.get(id);
  if (w) {
    if (w.minimized) restoreWindow(id);
    else focusWindow(id);
    if (opts && app.open) app.open(opts);
    return w.el;
  }
  return createWindow(id, opts);
}

function createWindow(id, opts) {
  var app = APPS[id];
  var vw = window.innerWidth, vh = window.innerHeight;
  var width = Math.min(app.w, vw - 32);
  var height = Math.min(app.h, vh - MENUBAR_H - dockReserve() + 40);
  var n = windows.size;
  var left = Math.max(12, Math.round((vw - width) / 2) + ((n % 6) - 2) * 28);
  var top = Math.max(MENUBAR_H + 10, Math.round((vh - height) / 2 - 24) + ((n % 6) - 2) * 24);

  var el = document.createElement('div');
  el.className = 'window app-' + id;
  el.id = 'win-' + id;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', app.name);
  el.style.cssText = 'width:' + width + 'px;height:' + height + 'px;left:' + left + 'px;top:' + top + 'px;z-index:' + (++zTop) + ';';
  el.innerHTML =
    '<div class="tl-group" data-nodrag>' +
      '<button class="tl tl-red" aria-label="Close" onclick="closeWindow(\'' + id + '\')"></button>' +
      '<button class="tl tl-yellow" aria-label="Minimize" onclick="minimizeWindow(\'' + id + '\')"></button>' +
      '<button class="tl tl-green" aria-label="Zoom" onclick="toggleMaxWindow(\'' + id + '\')"></button>' +
    '</div>' +
    '<div class="win-body" id="body-' + id + '">' + app.content() + '</div>' +
    ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(function (d) { return '<div class="rz rz-' + d + '" data-dir="' + d + '"></div>'; }).join('');

  document.body.appendChild(el);
  var rec = { id: id, el: el, minimized: false, maximized: false, origRect: null, snapped: false };
  windows.set(id, rec);
  focusWindow(id);
  updateDockDot(id, true);
  dockBounce(id);
  if (app.init) app.init(el, opts || {});
  updateWindowMenu();
  return el;
}

function focusWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  windows.forEach(function (x) { x.el.classList.add('inactive'); });
  w.el.classList.remove('inactive');
  w.el.style.zIndex = ++zTop;
  setActiveApp(id);
}

function topWindowId(excludeId) {
  var top = null, topZ = -1;
  windows.forEach(function (w) {
    if (w.minimized || w.id === excludeId) return;
    var z = parseInt(w.el.style.zIndex, 10) || 0;
    if (z > topZ) { topZ = z; top = w.id; }
  });
  return top;
}

function closeWindow(id) {
  var w = windows.get(id);
  if (!w || w.closing) return;
  w.closing = true;
  var done = function () {
    if (w.el.parentNode) w.el.parentNode.removeChild(w.el);
    windows.delete(id);
    updateDockDot(id, false);
    if (typeof onWindowClosed === 'function') onWindowClosed(id);
    var next = topWindowId();
    if (next) focusWindow(next); else setActiveApp('finder');
    updateWindowMenu();
  };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !w.el.animate) return done();
  w.el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.94)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
}

function dockTargetPoint(id) {
  var icon = document.querySelector('#dock-' + id + ' .dock-icon-wrap') || document.getElementById('dock');
  if (!icon || icon.offsetParent === null && !isMobileViewport()) return { x: window.innerWidth / 2, y: window.innerHeight };
  var r = icon.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function minimizeWindow(id) {
  var w = windows.get(id);
  if (!w || w.minimized) return;
  w.minimized = true;
  var r = w.el.getBoundingClientRect();
  var t = dockTargetPoint(id);
  var dx = t.x - (r.left + r.width / 2), dy = t.y - (r.top + r.height / 2);
  var finish = function () { w.el.style.display = 'none'; };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !w.el.animate) finish();
  else {
    var a = w.el.animate([
      { transform: 'none', opacity: 1, offset: 0 },
      { transform: 'translate(' + dx * 0.5 + 'px,' + dy * 0.5 + 'px) scale(0.55, 0.35)', opacity: 0.9, offset: 0.55 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.06)', opacity: 0, offset: 1 }
    ], { duration: 480, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    a.onfinish = function () { finish(); a.cancel(); };
  }
  var dot = document.getElementById('dock-' + id);
  if (dot) dot.classList.add('is-minimized');
  var next = topWindowId(id);
  if (next) focusWindow(next); else setActiveApp('finder');
}

function restoreWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  w.minimized = false;
  w.el.style.display = 'flex';
  var dock = document.getElementById('dock-' + id);
  if (dock) dock.classList.remove('is-minimized');
  var r = w.el.getBoundingClientRect();
  var t = dockTargetPoint(id);
  var dx = t.x - (r.left + r.width / 2), dy = t.y - (r.top + r.height / 2);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && w.el.animate) {
    w.el.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0.06)', opacity: 0 },
      { transform: 'none', opacity: 1 }
    ], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  focusWindow(id);
}

function workArea() {
  // Area between the menu bar and the top of the dock.
  return { x: 0, y: MENUBAR_H, w: window.innerWidth, h: window.innerHeight - MENUBAR_H - dockReserve() + 12 };
}

function setWindowRect(w, r, animate) {
  var el = w.el;
  if (animate) {
    el.classList.add('animating');
    clearTimeout(w._animT);
    w._animT = setTimeout(function () { el.classList.remove('animating'); }, 380);
  }
  el.style.left = Math.round(r.x) + 'px';
  el.style.top = Math.round(r.y) + 'px';
  el.style.width = Math.round(r.w) + 'px';
  el.style.height = Math.round(r.h) + 'px';
}

function currentRect(w) {
  return { x: parseInt(w.el.style.left, 10) || 0, y: parseInt(w.el.style.top, 10) || 0, w: w.el.offsetWidth, h: w.el.offsetHeight };
}

function toggleMaxWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  if (!w.maximized && !w.snapped) {
    w.origRect = currentRect(w);
    var a = workArea();
    setWindowRect(w, { x: a.x, y: a.y, w: a.w, h: a.h }, true);
    w.maximized = true;
    w.el.classList.add('is-max');
  } else {
    if (w.origRect) setWindowRect(w, w.origRect, true);
    w.maximized = false;
    w.snapped = false;
    w.el.classList.remove('is-max');
  }
  focusWindow(id);
}

function snapWindow(id, zone) {
  var w = windows.get(id);
  if (!w) return;
  var a = workArea();
  if (!w.maximized && !w.snapped) w.origRect = currentRect(w);
  if (zone === 'top') { setWindowRect(w, a, true); w.maximized = true; w.snapped = false; w.el.classList.add('is-max'); return; }
  var half = Math.floor(a.w / 2);
  setWindowRect(w, zone === 'left' ? { x: a.x + 6, y: a.y + 6, w: half - 9, h: a.h - 12 } : { x: a.x + half + 3, y: a.y + 6, w: half - 9, h: a.h - 12 }, true);
  w.snapped = true;
  w.maximized = false;
  w.el.classList.remove('is-max');
}

function snapZoneFor(x, y) {
  if (isMobileViewport()) return null;
  if (y <= MENUBAR_H + 4) return 'top';
  if (x <= 6) return 'left';
  if (x >= window.innerWidth - 7) return 'right';
  return null;
}

function showSnapPreview(zone) {
  var p = document.getElementById('snap-preview');
  if (!p) return;
  if (!zone) { p.classList.remove('show'); return; }
  var a = workArea(), half = Math.floor(a.w / 2), r;
  if (zone === 'top') r = { x: a.x + 6, y: a.y + 6, w: a.w - 12, h: a.h - 12 };
  else if (zone === 'left') r = { x: a.x + 6, y: a.y + 6, w: half - 9, h: a.h - 12 };
  else r = { x: a.x + half + 3, y: a.y + 6, w: half - 9, h: a.h - 12 };
  p.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;';
  p.classList.add('show');
}

/* ---------- Active app / menus / cycling ---------- */
function setActiveApp(id) {
  activeApp = id;
  if (typeof renderAppMenu === 'function') renderAppMenu(id);
  var dock = document.querySelectorAll('.dock-item');
  dock.forEach(function (d) { d.classList.toggle('is-active', d.id === 'dock-' + id && windows.has(id)); });
  if (typeof updateWindowMenu === 'function') updateWindowMenu();
}

function hideApp(id) { if (windows.has(id)) minimizeWindow(id); }
function quitApp(id) { if (windows.has(id)) closeWindow(id); }

function closeTopWindow() { var t = topWindowId(); if (t) closeWindow(t); }
function minimizeTopWindow() { var t = topWindowId(); if (t) minimizeWindow(t); }
function toggleMaximize() { var t = topWindowId(); if (t) toggleMaxWindow(t); }

function cycleWindows() {
  var list = [];
  windows.forEach(function (w) { list.push(w); });
  if (list.length < 2) return;
  list.sort(function (a, b) { return (parseInt(a.el.style.zIndex, 10) || 0) - (parseInt(b.el.style.zIndex, 10) || 0); });
  var back = list[0];
  if (back.minimized) restoreWindow(back.id); else focusWindow(back.id);
}

function tileAllWindows() {
  var open = [];
  windows.forEach(function (w) { if (!w.minimized) open.push(w); });
  if (!open.length) return;
  var a = workArea();
  var cols = Math.ceil(Math.sqrt(open.length));
  var rows = Math.ceil(open.length / cols);
  var cw = Math.floor((a.w - 12) / cols), ch = Math.floor((a.h - 12) / rows);
  open.forEach(function (w, i) {
    w.maximized = false; w.snapped = false; w.el.classList.remove('is-max');
    setWindowRect(w, { x: a.x + 6 + (i % cols) * cw, y: a.y + 6 + Math.floor(i / cols) * ch, w: cw - 6, h: ch - 6 }, true);
  });
}

/* ---------- Pointer interactions (drag / resize) — global, registered once ---------- */
var dragState = null;
var resizeState = null;

function initWindowInteractions() {
  document.addEventListener('pointerdown', function (e) {
    var winEl = e.target.closest ? e.target.closest('.window') : null;
    if (!winEl) return;
    var id = winEl.id.replace('win-', '');
    var w = windows.get(id);
    if (!w) return;
    if (winEl.classList.contains('inactive') || parseInt(winEl.style.zIndex, 10) !== zTop) focusWindow(id);
    if (isMobileViewport()) return;

    var handle = e.target.closest('.rz');
    if (handle && !w.maximized) {
      resizeState = { id: id, dir: handle.getAttribute('data-dir'), sx: e.clientX, sy: e.clientY, rect: currentRect(w) };
      document.body.classList.add('is-dragging');
      e.preventDefault();
      return;
    }
    var dragRegion = e.target.closest('.win-drag');
    if (!dragRegion || e.target.closest('button, input, textarea, select, a, [data-nodrag], .tl-group, [contenteditable]')) return;
    if (e.button !== 0) return;
    var r = currentRect(w);
    var restoreFromMax = w.maximized || w.snapped;
    dragState = { id: id, sx: e.clientX, sy: e.clientY, rect: r, moved: false, restore: restoreFromMax, zone: null };
    e.preventDefault();
  });

  document.addEventListener('pointermove', function (e) {
    if (resizeState) { doResize(e); return; }
    if (!dragState) return;
    var w = windows.get(dragState.id);
    if (!w) { dragState = null; return; }
    var dx = e.clientX - dragState.sx, dy = e.clientY - dragState.sy;
    if (!dragState.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!dragState.moved) {
      dragState.moved = true;
      document.body.classList.add('is-dragging');
      if (dragState.restore && w.origRect) {
        // Pull the window out of maximized/snapped state, keeping the cursor proportionally placed.
        var ratio = (e.clientX - dragState.rect.x) / Math.max(1, dragState.rect.w);
        var nr = { x: e.clientX - w.origRect.w * ratio, y: dragState.rect.y, w: w.origRect.w, h: w.origRect.h };
        setWindowRect(w, nr, false);
        w.maximized = false; w.snapped = false; w.el.classList.remove('is-max');
        dragState.rect = { x: nr.x, y: nr.y, w: nr.w, h: nr.h };
        dragState.sx = e.clientX; dragState.sy = e.clientY;
        dx = 0; dy = 0;
      }
    }
    var vw = window.innerWidth, vh = window.innerHeight;
    var nx = Math.max(-dragState.rect.w + 120, Math.min(dragState.rect.x + dx, vw - 120));
    var ny = Math.max(MENUBAR_H, Math.min(dragState.rect.y + dy, vh - 60));
    w.el.style.left = Math.round(nx) + 'px';
    w.el.style.top = Math.round(ny) + 'px';
    var zone = snapZoneFor(e.clientX, e.clientY);
    if (zone !== dragState.zone) { dragState.zone = zone; showSnapPreview(zone); }
  });

  var end = function () {
    if (resizeState) { resizeState = null; document.body.classList.remove('is-dragging'); return; }
    if (!dragState) return;
    var st = dragState;
    dragState = null;
    document.body.classList.remove('is-dragging');
    showSnapPreview(null);
    if (st.moved && st.zone) snapWindow(st.id, st.zone);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);

  document.addEventListener('dblclick', function (e) {
    var region = e.target.closest ? e.target.closest('.win-drag') : null;
    if (!region || e.target.closest('button, input, textarea, select, a, [data-nodrag], .tl-group')) return;
    var winEl = region.closest('.window');
    if (winEl && !isMobileViewport()) toggleMaxWindow(winEl.id.replace('win-', ''));
  });

  window.addEventListener('resize', function () {
    var a = workArea();
    windows.forEach(function (w) {
      if (w.maximized) { setWindowRect(w, a, false); return; }
      var r = currentRect(w);
      r.w = Math.min(r.w, window.innerWidth - 8);
      r.x = Math.max(-r.w + 120, Math.min(r.x, window.innerWidth - 120));
      r.y = Math.max(MENUBAR_H, Math.min(r.y, window.innerHeight - 60));
      setWindowRect(w, r, false);
    });
  });
}

function doResize(e) {
  var s = resizeState;
  var w = windows.get(s.id);
  if (!w) { resizeState = null; return; }
  var app = APPS[s.id] || {};
  var minW = app.minW || 420, minH = app.minH || 300;
  var dx = e.clientX - s.sx, dy = e.clientY - s.sy;
  var r = { x: s.rect.x, y: s.rect.y, w: s.rect.w, h: s.rect.h };
  if (s.dir.indexOf('e') > -1) r.w = Math.max(minW, s.rect.w + dx);
  if (s.dir.indexOf('s') > -1) r.h = Math.max(minH, s.rect.h + dy);
  if (s.dir.indexOf('w') > -1) { r.w = Math.max(minW, s.rect.w - dx); r.x = s.rect.x + (s.rect.w - r.w); }
  if (s.dir.indexOf('n') > -1) {
    r.h = Math.max(minH, s.rect.h - dy);
    r.y = s.rect.y + (s.rect.h - r.h);
    if (r.y < MENUBAR_H) { r.h -= (MENUBAR_H - r.y); r.y = MENUBAR_H; }
  }
  setWindowRect(w, r, false);
  w.snapped = false;
}
