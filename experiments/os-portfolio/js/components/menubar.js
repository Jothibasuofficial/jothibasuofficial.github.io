// ===== MENU BAR & SYSTEM MENUS =====
var openMenuEl = null;
var lastClockDay = -1, lastClockKey = '';

function pad2(x) { return x < 10 ? '0' + x : '' + x; }

function updateClock() {
  var now = new Date();
  var key = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate() + ' ' + now.getHours() + ':' + now.getMinutes();
  if (key === lastClockKey) return; // nothing visible changes between minutes: don't touch the DOM (repaints made the bar blink)
  lastClockKey = key;
  var h = now.getHours(), m = now.getMinutes();
  var h12 = h % 12 || 12;
  var ampm = h >= 12 ? 'PM' : 'AM';
  var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var el = document.getElementById('mb-clock');
  if (el) el.textContent = days[now.getDay()].slice(0, 3) + ' ' + months[now.getMonth()].slice(0, 3) + ' ' + now.getDate() + ' ' + h12 + ':' + pad2(m) + ' ' + ampm;

  var longDate = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + now.getDate();
  var set = function (id, text) { var n = document.getElementById(id); if (n) n.textContent = text; };
  set('cc-time', h12 + ':' + pad2(m));
  set('cc-date', longDate);
  set('lock-time', h12 + ':' + pad2(m));
  set('lock-date', longDate);

  if (lastClockDay !== now.getDate()) {
    lastClockDay = now.getDate();
    if (typeof renderWidgets === 'function') renderWidgets();
  }
}

/* ---------- Wi-Fi & Battery popovers (real values where the browser exposes them) ---------- */
var battRef = null, statusKind = null;

function closeStatusPop() {
  var pop = document.getElementById('status-pop');
  if (pop) pop.classList.remove('open');
  document.querySelectorAll('[data-pop].active').forEach(function (b) { b.classList.remove('active'); });
  statusKind = null;
}

function toggleStatusPop(kind) {
  if (statusKind === kind) { closeStatusPop(); return; }
  closeAllMenus();
  if (typeof closeControlCenter === 'function') closeControlCenter();
  statusKind = kind;
  var btn = document.querySelector('[data-pop="' + kind + '"]');
  if (btn) btn.classList.add('active');
  renderStatusPop();
  var pop = document.getElementById('status-pop');
  if (pop && btn) {
    var r = btn.getBoundingClientRect();
    pop.style.right = Math.max(8, window.innerWidth - r.right - 4) + 'px';
    pop.classList.add('open');
  }
}

function fmtDuration(s) {
  if (!isFinite(s) || s <= 0) return '';
  var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  if (m === 60) { h += 1; m = 0; }
  return (h ? h + ' h ' : '') + m + ' min';
}

function renderStatusPop() {
  var pop = document.getElementById('status-pop');
  if (!pop || !statusKind) return;
  var open = function (code) { return 'onclick="closeStatusPop();' + code + '"'; };
  if (statusKind === 'wifi') {
    var on = navigator.onLine, c = navigator.connection || {};
    var detail = [c.effectiveType ? String(c.effectiveType).toUpperCase() : '', c.downlink ? c.downlink + ' Mbps' : '', c.rtt ? c.rtt + ' ms latency' : ''].filter(Boolean).join(' · ');
    pop.innerHTML = '<div class="sp-head"><b>Wi-Fi</b><span class="sp-badge ' + (on ? 'ok' : 'off') + '">' + (on ? 'Connected' : 'Not connected') + '</span></div>' +
      '<div class="sp-row"><span class="sp-ico ' + (on ? 'on' : '') + '">' + sym('map', 15) + '</span><div><b>' + (on ? 'Internet reachable' : 'No internet connection') + '</b><i>' + (detail || (on ? 'Your browser reports an active connection' : 'Reconnect to load live content')) + '</i></div></div>' +
      '<div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Network Settings…</button>';
  } else {
    var b = battRef;
    if (!b) {
      pop.innerHTML = '<div class="sp-head"><b>Battery</b></div><div class="sp-row"><div><b>Not available</b><i>This browser doesn’t share battery information with web pages.</i></div></div><div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Battery Settings…</button>';
    } else {
      var pct = Math.round(b.level * 100), left = b.charging ? fmtDuration(b.chargingTime) : fmtDuration(b.dischargingTime);
      pop.innerHTML = '<div class="sp-head"><b>Battery</b><span class="sp-pct">' + pct + '%</span></div>' +
        '<div class="sp-bar"><i class="' + (b.charging ? 'chg' : pct <= 20 ? 'low' : '') + '" style="width:' + pct + '%"></i></div>' +
        '<div class="sp-kv"><span>Power Source</span><b>' + (b.charging ? 'Power Adapter' : 'Battery') + '</b></div>' +
        '<div class="sp-kv"><span>' + (b.charging ? 'Until full' : 'Time remaining') + '</span><b>' + (left || (b.charging && pct === 100 ? 'Fully charged' : 'Calculating…')) + '</b></div>' +
        '<div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Battery Settings…</button>';
    }
  }
}

/* ---------- Battery & network (real values where the browser exposes them) ---------- */
function initStatusItems() {
  var apply = function (b) {
    battRef = b;
    if (statusKind === 'battery') renderStatusPop();
    var fill = document.getElementById('battery-fill');
    var wrap = document.getElementById('mb-battery');
    var pct = Math.round(b.level * 100);
    if (fill) fill.setAttribute('width', Math.max(1.5, 14 * b.level).toFixed(1));
    if (wrap) {
      wrap.title = 'Battery: ' + pct + '%' + (b.charging ? ' · Charging' : '');
      wrap.classList.toggle('charging', !!b.charging);
      wrap.classList.toggle('low', pct <= 20 && !b.charging);
    }
  };
  if (navigator.getBattery) {
    navigator.getBattery().then(function (b) {
      apply(b);
      ['levelchange', 'chargingchange'].forEach(function (ev) { b.addEventListener(ev, function () { apply(b); }); });
    }).catch(function () {});
  }
  var wifi = document.getElementById('mb-wifi');
  var net = function () {
    if (statusKind === 'wifi') renderStatusPop();
    if (!wifi) return;
    wifi.classList.toggle('offline', !navigator.onLine);
    wifi.title = navigator.onLine ? 'Wi-Fi: Connected' : 'Wi-Fi: Not Connected';
  };
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  net();
}

/* ---------- Menus ---------- */
function closeAllMenus() {
  document.querySelectorAll('.dropdown.open').forEach(function (d) { d.classList.remove('open'); });
  document.querySelectorAll('.mb-item.active').forEach(function (i) { i.classList.remove('active'); });
  openMenuEl = null;
  closeStatusPop();
}

function openMenu(item) {
  var menu = document.getElementById('menu-' + item.getAttribute('data-menu'));
  if (!menu) return;
  closeAllMenus();
  menu.classList.add('open');
  item.classList.add('active');
  openMenuEl = menu;
}

function renderAppMenu(id) {
  var app = APPS[id] || APPS.finder;
  var nameEl = document.getElementById('mb-appname');
  var menu = document.getElementById('menu-app');
  if (nameEl) nameEl.firstChild.nodeValue = app.name;
  if (!menu) return;
  var isDesktop = !windows.has(id);
  menu.innerHTML =
    '<div class="dd-item" data-action="about-app:' + id + '">About ' + app.name + '</div>' +
    '<div class="dd-sep"></div>' +
    '<div class="dd-item" data-action="sys-settings">Settings… <span class="dd-shortcut">⌘,</span></div>' +
    '<div class="dd-sep"></div>' +
    '<div class="dd-item' + (isDesktop ? ' disabled' : '') + '" data-action="hide:' + id + '">Hide ' + app.name + ' <span class="dd-shortcut">⌘H</span></div>' +
    '<div class="dd-item' + (isDesktop ? ' disabled' : '') + '" data-action="quit:' + id + '">Quit ' + app.name + ' <span class="dd-shortcut">⌘Q</span></div>';
}

function updateWindowMenu() {
  var list = document.getElementById('menu-window-list');
  if (!list) return;
  var html = '';
  windows.forEach(function (w) {
    var app = APPS[w.id];
    html += '<div class="dd-item" data-action="focus:' + w.id + '"><span class="dd-check">' + (w.id === activeApp ? '✓' : '') + '</span>' + app.name + '</div>';
  });
  list.innerHTML = html ? '<div class="dd-sep"></div>' + html : '';
}

/* ---------- Action router ---------- */
function handleAction(action) {
  var param = null;
  var ix = action.indexOf(':');
  if (ix > -1) { param = action.slice(ix + 1); action = action.slice(0, ix); }

  switch (action) {
    case 'about-mac': openOrFocusWindow('settings', { pane: 'about' }); break;
    case 'about-app':
      if (param === 'finder' || !APPS[param]) openOrFocusWindow('settings', { pane: 'about' });
      else openOrFocusWindow('notes', { note: 'about' });
      break;
    case 'sys-settings': openOrFocusWindow('settings'); break;
    case 'toggle-theme': toggleTheme(); break;
    case 'sleep': sleepScreen(); break;
    case 'restart': restartSystem(); break;
    case 'shutdown': shutdownSystem(); break;
    case 'lock': openLockScreen(); break;
    case 'main-portfolio': goClassic(); break;
    case 'new-finder': openOrFocusWindow('finder'); break;
    case 'new-tab': openOrFocusWindow('safari', { newTab: true }); break;
    case 'close-win': closeTopWindow(); break;
    case 'close-all': windows.forEach(function (w) { closeWindow(w.id); }); break;
    case 'minimize-win': minimizeTopWindow(); break;
    case 'zoom-win': toggleMaximize(); break;
    case 'tile-win': tileAllWindows(); break;
    case 'bring-front': windows.forEach(function (w) { if (w.minimized) restoreWindow(w.id); else focusWindow(w.id); }); break;
    case 'macos-help':
      openOrFocusWindow('terminal');
      setTimeout(function () { if (typeof termRun === 'function') termRun('help'); }, 160);
      break;
    case 'shortcuts': showShortcuts(); break;
    case 'about-jb': openOrFocusWindow('notes', { note: 'about' }); break;
    case 'show-sidebar': openOrFocusWindow('finder', { toggle: 'sidebar' }); break;
    case 'view-icons': openOrFocusWindow('finder', { view: 'icons' }); break;
    case 'view-list': openOrFocusWindow('finder', { view: 'list' }); break;
    case 'view-gallery': openOrFocusWindow('finder', { view: 'gallery' }); break;
    case 'fullscreen':
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      break;
    case 'open-terminal': openOrFocusWindow('terminal'); break;
    case 'get-info': openOrFocusWindow('notes', { note: 'about' }); break;
    case 'change-wallpaper':
      var wp = cycleWallpaper();
      showNotification('assets/images/macOS/setings.png', 'System Settings', 'Wallpaper changed', wp.name);
      break;
    case 'open': openOrFocusWindow(param); break;
    case 'focus': openOrFocusWindow(param); break;
    case 'hide': hideApp(param); break;
    case 'quit': quitApp(param); break;
    case 'edit':
      try { document.execCommand(param); } catch (e) { /* unsupported */ }
      break;
    case 'resume': window.open(PERSON.resume, '_blank'); break;
  }
}

function initMenuBar() {
  var items = document.querySelectorAll('.mb-item[data-menu]');
  items.forEach(function (item) {
    item.addEventListener('click', function (e) {
      if (e.target.closest('.dropdown')) return; // clicks inside a dropdown are handled by the router
      e.stopPropagation();
      if (item.classList.contains('active')) closeAllMenus();
      else openMenu(item);
    });
    // Native: once a menu is open, hovering a neighbouring title switches to it.
    item.addEventListener('mouseenter', function () {
      if (openMenuEl && !item.classList.contains('active')) openMenu(item);
    });
  });

  // Delegated so dynamically rendered items (app menu, window list) work too.
  document.addEventListener('click', function (e) {
    var it = e.target.closest ? e.target.closest('.dd-item[data-action]') : null;
    if (!it || it.classList.contains('disabled')) return;
    e.stopPropagation();
    var action = it.getAttribute('data-action');
    closeAllMenus();
    if (typeof contextMenuClose === 'function') contextMenuClose();
    handleAction(action);
  });

  // Keep focus (and text selection) in the page while using the Edit menu.
  document.querySelectorAll('.dropdown, .cm-panel').forEach(function (d) { d.addEventListener('mousedown', function (e) { e.preventDefault(); }); });

  renderAppMenu('finder');
  initStatusItems();
}
