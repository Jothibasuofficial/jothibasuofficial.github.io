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

/* ---------- Pointer interactions (drag / resize) — global, registered once ---------- */
var dragState = null;
var resizeState = null;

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
