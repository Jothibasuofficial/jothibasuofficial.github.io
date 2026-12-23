// ===== DESKTOP: icons, widgets, context menu, login / sleep / power, shortcuts =====
var unlocked = false;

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
