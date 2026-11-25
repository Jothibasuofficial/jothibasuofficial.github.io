// ===== MENU BAR & SYSTEM MENUS =====
var currentTheme = 'light';
var openMenuEl = null;

function updateClock() {
  var now = new Date();
  var h = now.getHours(), m = now.getMinutes();
  var ampm = h >= 12 ? 'PM' : 'AM';
  var h12 = h % 12 || 12;
  var pad = function (x) { return x < 10 ? '0' + x : '' + x; };
  var timeStr = h12 + ':' + pad(m) + ' ' + ampm;

  var el = document.getElementById('mb-clock');
  if (el) el.textContent = timeStr;

  var ccT = document.getElementById('cc-time');
  if (ccT) ccT.textContent = h12 + ':' + pad(m);

  var ccD = document.getElementById('cc-date');
  if (ccD) {
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    ccD.textContent = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + now.getDate();
  }

  var lt = document.getElementById('lock-time');
  if (lt) lt.textContent = h12 + ':' + pad(m);

  var ld = document.getElementById('lock-date');
  if (ld) {
    var days2 = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var months2 = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    ld.textContent = days2[now.getDay()] + ', ' + months2[now.getMonth()] + ' ' + now.getDate();
  }
}

function toggleTheme() {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);

  var lbl = document.getElementById('theme-label');
  if (lbl) lbl.textContent = currentTheme === 'dark' ? 'Dark' : 'Light';

  var ccDark = document.getElementById('cc-dark');
  if (ccDark) {
    if (currentTheme === 'dark') ccDark.classList.add('on');
    else ccDark.classList.remove('on');
  }
}

function closeAllMenus() {
  document.querySelectorAll('.dropdown.open').forEach(function (d) {
    d.classList.remove('open');
  });
  document.querySelectorAll('.mb-item.active').forEach(function (i) {
    i.classList.remove('active');
  });
  openMenuEl = null;
}

function handleAction(action) {
  switch (action) {
    case 'about-mac':
      showNotification('🖥️', 'macOS', 'macOS', 'Build 27.0.0 (ARM64)');
      break;
    case 'sys-settings':
      showNotification('⚙️', 'System Settings', 'Opening Settings…', 'Appearance & Display');
      break;
    case 'toggle-theme':
      toggleTheme();
      break;
    case 'sleep':
      openLockScreen();
      break;
    case 'restart':
      bootAnimation();
      break;
    case 'shutdown':
      document.body.style.transition = 'opacity 1s';
      document.body.style.opacity = '0';
      setTimeout(function () { document.body.style.opacity = '1'; }, 1200);
      break;
    case 'lock':
      openLockScreen();
      break;
    case 'main-portfolio':
      window.location.href = '../../index.html';
      break;
    case 'new-finder':
      openOrFocusWindow('finder');
      break;
    case 'new-tab':
      showNotification('📂', 'Finder', 'New Tab Opened', 'Recents');
      break;
    case 'close-win':
      closeTopWindow();
      break;
    case 'close-all':
      windows.forEach(function (w) { closeWindow(w.id); });
      break;
    case 'minimize-win':
      minimizeTopWindow();
      break;
    case 'zoom-win':
      toggleMaximize();
      break;
    case 'tile-win':
      showNotification('⬜', 'Window Manager', 'Tile Window', 'Not available in this mode');
      break;
    case 'bring-front':
      windows.forEach(function (w) { focusWindow(w.id); });
      break;
    case 'macos-help':
      showNotification('❓', 'Help', 'macOS 27 Help', 'No results for "help"');
      break;
    case 'shortcuts':
      showNotification('⌨️', 'Shortcuts', 'Keyboard Shortcuts', '⌘Space: Spotlight · ⌘W: Close · ⌘M: Minimize');
      break;
    case 'about-jb':
      openOrFocusWindow('textedit');
      break;
    case 'show-sidebar':
      showNotification('📋', 'Finder', 'Sidebar', 'Already visible');
      break;
    case 'show-toolbar':
      showNotification('🔧', 'Finder', 'Toolbar', 'Already visible');
      break;
    case 'fullscreen':
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
      }
      break;
    case 'view-icons':
      showNotification('⬛', 'Finder', 'View', 'Icon View');
      break;
    case 'view-list':
      showNotification('☰', 'Finder', 'View', 'List View');
      break;
    case 'open-terminal':
      openOrFocusWindow('terminal');
      break;
    case 'get-info':
      showNotification('ℹ️', 'Finder', 'Get Info', 'Desktop — macOS');
      break;
    case 'change-wallpaper':
      showNotification('🖼️', 'System Settings', 'Wallpaper', 'Jothibasu — Default wallpaper active');
      break;
  }
}

function initMenuBar() {
  document.querySelectorAll('.mb-item[data-menu]').forEach(function (item) {
    item.addEventListener('click', function (e) {
      e.stopPropagation();
      var menuId = 'menu-' + this.getAttribute('data-menu');
      var menu = document.getElementById(menuId);
      if (!menu) return;
      if (menu.classList.contains('open')) {
        closeAllMenus();
      } else {
        closeAllMenus();
        menu.classList.add('open');
        this.classList.add('active');
        openMenuEl = menu;
      }
    });
  });

  document.querySelectorAll('.dd-item[data-action], .cm-panel .dd-item[data-action]').forEach(function (item) {
    item.addEventListener('click', function (e) {
      e.stopPropagation();
      var action = this.getAttribute('data-action');
      handleAction(action);
      closeAllMenus();
      contextMenuClose();
    });
  });
}
