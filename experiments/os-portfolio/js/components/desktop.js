// ===== DESKTOP: icons, widgets, context menu, login / sleep / power, shortcuts =====
var unlocked = false;

function folderSVG(c1, c2) {
  var id = 'f' + Math.random().toString(36).slice(2, 7);
  return '<svg viewBox="0 0 64 52" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="M3 7a5 5 0 015-5h13.2a5 5 0 013.8 1.8L28 7h28a5 5 0 015 5v32a5 5 0 01-5 5H8a5 5 0 01-5-5V7z" fill="' + c2 + '" opacity=".9"/>' +
    '<rect x="2" y="12" width="60" height="38" rx="5" fill="url(#' + id + 'a)"/><rect x="2" y="12" width="60" height="14" rx="5" fill="url(#' + id + 'b)"/></svg>';
}
function pdfSVG() {
  return '<svg viewBox="0 0 48 60" width="100%" height="100%" aria-hidden="true"><path d="M6 4a4 4 0 014-4h20l14 14v42a4 4 0 01-4 4H10a4 4 0 01-4-4V4z" fill="#fff"/><path d="M30 0l14 14H34a4 4 0 01-4-4V0z" fill="#d8dce6"/><rect x="6" y="36" width="38" height="14" rx="3" fill="#FF453A"/><text x="25" y="46.6" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-weight="700" font-size="9" fill="#fff">PDF</text></svg>';
}

var DESKTOP_ICONS = [
  { id: 'di-projects', label: 'Projects', art: function () { return folderSVG('#8AD2FF', '#3C9CF5'); }, run: "openOrFocusWindow('finder',{loc:'projects'})" },
  { id: 'di-labs', label: 'Playgrounds', art: function () { return folderSVG('#C9A6FF', '#8B5CF6'); }, run: "openOrFocusWindow('finder',{loc:'playgrounds'})" },
  { id: 'di-resume', label: 'Resume.pdf', art: pdfSVG, run: "handleAction('resume')", pdf: true }
];

function renderDesktopIcons() {
  var host = document.getElementById('desktop-icons');
  if (!host) return;
  host.innerHTML = DESKTOP_ICONS.map(function (d) {
    return '<div class="di-item" id="' + d.id + '" tabindex="0" role="button" aria-label="' + d.label + '" onclick="selectDesktopIcon(this);if(window.matchMedia(\'(pointer: coarse)\').matches){' + d.run + '}" ondblclick="' + d.run + '" onkeydown="if(event.key===\'Enter\'){' + d.run + '}">' +
      '<div class="di-icon' + (d.pdf ? ' pdf' : '') + '">' + d.art() + '</div><div class="di-label">' + d.label + '</div></div>';
  }).join('');
}

function selectDesktopIcon(el) {
  document.querySelectorAll('.di-item').forEach(function (d) { d.classList.remove('selected'); });
  el.classList.add('selected');
}
function deselectAllDesktopIcons() { document.querySelectorAll('.di-item.selected').forEach(function (d) { d.classList.remove('selected'); }); }

/* ---------- Widgets ---------- */
function renderWidgets() {
  var host = document.getElementById('widgets');
  if (!host) return;
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
  var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  var monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m];
  var cells = '';
  ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(function (d) { cells += '<i class="dow">' + d + '</i>'; });
  for (var b = 0; b < first; b++) cells += '<i></i>';
  for (var d = 1; d <= days; d++) cells += '<i class="' + (d === today ? 'today' : '') + '">' + d + '</i>';
  var cur = EXPERIENCE[0];
  host.innerHTML =
    '<div class="widget w-cal"><div class="w-cal-h"><b>' + monthName.toUpperCase() + '</b><span>' + y + '</span></div><div class="w-cal-g">' + cells + '</div></div>' +
    '<button class="widget w-me" onclick="openOrFocusWindow(\'notes\',{note:\'about\'})"><img src="' + PERSON.avatar + '" alt=""><span class="w-me-t"><i class="live"></i><em>Currently</em><b>' + PERSON.name + '</b><small>' + 'CTSO' + ' · ' + cur.company + '</small></span></button>';
}

/* ---------- Context menu ---------- */
function showContextMenu(e) {
  e.preventDefault();
  closeAllMenus();
  var cm = document.getElementById('context-menu');
  if (!cm) return;
  cm.classList.add('open');
  var w = cm.offsetWidth || 230, h = cm.offsetHeight || 220;
  cm.style.left = Math.max(6, Math.min(e.clientX, window.innerWidth - w - 6)) + 'px';
  cm.style.top = Math.max(32, Math.min(e.clientY, window.innerHeight - h - 6)) + 'px';
}
function contextMenuClose() { var cm = document.getElementById('context-menu'); if (cm) cm.classList.remove('open'); }

/* ---------- Lock / login ---------- */
var afterUnlock = null;

function openLockScreen(cb) {
  var ls = document.getElementById('lock-screen');
  if (!ls) return;
  closeControlCenter(); closeSpotlight(); closeAllMenus(); contextMenuClose();
  afterUnlock = typeof cb === 'function' ? cb : null;
  ls.classList.remove('leaving');
  ls.classList.add('open');
  document.getElementById('lock-pass').classList.remove('typed');
  document.getElementById('lock-dots').innerHTML = '';
  updateClock();
  setTimeout(function () { var b = document.getElementById('lock-enter'); if (b) b.focus({ preventScroll: true }); }, 60);
}

function closeLockScreen() {
  var ls = document.getElementById('lock-screen');
  if (!ls || !ls.classList.contains('open') || ls.classList.contains('leaving')) return;
  var pass = document.getElementById('lock-pass'), dots = document.getElementById('lock-dots');
  pass.classList.add('typed');
  var n = 0;
  var t = setInterval(function () {
    dots.insertAdjacentHTML('beforeend', '<i></i>');
    if (++n >= 8) {
      clearInterval(t);
      ls.classList.add('leaving');
      setTimeout(function () {
        ls.classList.remove('open', 'leaving');
        unlocked = true;
        try { sessionStorage.setItem('jb-os-unlocked', '1'); } catch (e) { /* storage blocked */ }
        var cb = afterUnlock; afterUnlock = null;
        if (cb) cb();
      }, 520);
    }
  }, 38);
}

/* ---------- Sleep / restart / shut down ---------- */
function sleepScreen() {
  var p = document.getElementById('power-screen');
  p.className = 'sleep';
  p.innerHTML = '';
  var wake = function () { p.className = ''; p.removeEventListener('pointerdown', wake); document.removeEventListener('keydown', wake); openLockScreen(); };
  setTimeout(function () { p.addEventListener('pointerdown', wake); document.addEventListener('keydown', wake); }, 400);
}

function shutdownSystem() {
  var p = document.getElementById('power-screen');
  p.className = 'off';
  p.innerHTML = '<button class="power-btn" aria-label="Power on" onclick="powerOn()"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1011.2 0"/></svg></button><div class="power-hint">Click to power on</div>';
  windows.forEach(function (w) { closeWindow(w.id); });
  unlocked = false;
  try { sessionStorage.removeItem('jb-os-unlocked'); } catch (e) { /* ignore */ }
}
function powerOn() { var p = document.getElementById('power-screen'); p.className = ''; p.innerHTML = ''; runBoot(false); }
function restartSystem() { shutdownSystem(); setTimeout(powerOn, 900); }

/* ---------- Welcome sequence once unlocked ---------- */
function welcome() {
  document.body.classList.add('desktop-ready');
  showNotification('assets/images/macOS/portfolio.svg', 'Portfolio', 'Hi, I’m ' + PERSON.name, 'Explore the apps in the Dock — or press ⌘K to search.');
  setTimeout(function () { if (!windows.size) openOrFocusWindow('notes', { note: 'about' }); }, 700);
}

/* ---------- Keyboard shortcuts overlay ---------- */
var SHORTCUTS = [
  ['Spotlight search', '⌘ K  ·  /'], ['Close window', '⌘ W'], ['Minimize window', '⌘ M'], ['Quit app', '⌘ Q'], ['Hide app', '⌘ H'],
  ['Cycle windows', '⌘ `'], ['New Finder window', '⌘ N'], ['New Safari tab', '⌘ T'], ['Settings', '⌘ ,'], ['Lock screen', '⌃ ⌘ Q'], ['Quick Look (Finder)', 'Space'], ['Snap window', 'Drag to an edge']
];
function showShortcuts() {
  var h = document.getElementById('shortcuts');
  if (!h) return;
  h.innerHTML = '<div class="sc-backdrop" onclick="closeShortcuts()"></div><div class="sc-panel" role="dialog" aria-label="Keyboard Shortcuts"><h2>Keyboard Shortcuts</h2><dl>' +
    SHORTCUTS.map(function (s) { return '<dt>' + s[0] + '</dt><dd>' + s[1].split(/\s+/).map(function (k) { return k === '·' ? '<span>or</span>' : '<kbd>' + k + '</kbd>'; }).join('') + '</dd>'; }).join('') +
    '</dl><button class="btn btn-primary" onclick="closeShortcuts()">Done</button></div>';
  h.classList.add('open');
}
function closeShortcuts() { var h = document.getElementById('shortcuts'); if (h) { h.classList.remove('open'); h.innerHTML = ''; } }

/* ---------- Global wiring ---------- */
function initDesktop() {
  renderDesktopIcons();
  renderWidgets();
  initWindowInteractions();

  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t.closest && t.closest('input, textarea, [contenteditable]')) return; // keep native menu for text fields
    e.preventDefault();
    if (t.closest('.window') || t.closest('#dock') || t.closest('#menubar') || t.closest('#spotlight') || t.closest('#lock-screen')) return;
    showContextMenu(e);
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest('.mb-item') && !t.closest('.dropdown') && !t.closest('[data-pop]') && !t.closest('#status-pop')) closeAllMenus();
    if (ccOpen && !t.closest('#control-center') && !t.closest('#mb-cc')) closeControlCenter();
    if (!t.closest('#desktop-icons') && !t.closest('.dock-item')) deselectAllDesktopIcons();
    if (!t.closest('#context-menu')) contextMenuClose();
    if (t.id === 'wallpaper' || t.id === 'desktop-layer' || t.id === 'desktop' || t.id === 'widgets' || t.id === 'desktop-icons') {
      windows.forEach(function (w) { w.el.classList.add('inactive'); });
      setActiveApp('finder');
    }
  });

  document.addEventListener('keydown', function (e) {
    var key = e.key, mod = e.metaKey || e.ctrlKey;
    var typing = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || (e.target && e.target.isContentEditable);

    var ls = document.getElementById('lock-screen');
    if (ls && ls.classList.contains('open')) {
      if (key === 'Enter' || key === ' ' || key.length === 1) { e.preventDefault(); closeLockScreen(); }
      return;
    }
    if (key === 'Escape') {
      if (document.getElementById('quicklook').classList.contains('open')) closeQuickLook();
      else if (document.getElementById('shortcuts').classList.contains('open')) closeShortcuts();
      else if (spotlightOpen) closeSpotlight();
      else if (ccOpen) closeControlCenter();
      else { closeAllMenus(); contextMenuClose(); }
      return;
    }
    var ql = document.getElementById('quicklook');
    if (ql && ql.classList.contains('open')) {
      if (key === 'ArrowRight') qlStep(1); else if (key === 'ArrowLeft') qlStep(-1); else if (key === ' ') { e.preventDefault(); closeQuickLook(); }
      return;
    }
    if ((mod && (key === 'k' || key === 'K' || e.code === 'Space')) || (key === '/' && !typing && !mod)) { e.preventDefault(); spotlightOpen ? closeSpotlight() : openSpotlight(); return; }
    if (e.ctrlKey && e.metaKey && key.toLowerCase() === 'q') { e.preventDefault(); openLockScreen(); return; }
    if (!mod || typing && !['w', 'm', ','].includes(key)) return;
    var k = key.toLowerCase();
    if (k === 'w') { e.preventDefault(); closeTopWindow(); }
    else if (k === 'm') { e.preventDefault(); minimizeTopWindow(); }
    else if (k === 'n') { e.preventDefault(); openOrFocusWindow('finder'); }
    else if (k === 't') { e.preventDefault(); openOrFocusWindow('safari', { newTab: true }); }
    else if (k === ',') { e.preventDefault(); openOrFocusWindow('settings'); }
    else if (k === 'h') { e.preventDefault(); hideApp(activeApp); }
    else if (k === 'q') { e.preventDefault(); quitApp(activeApp); }
    else if (k === '`') { e.preventDefault(); cycleWindows(); }
  });
}
