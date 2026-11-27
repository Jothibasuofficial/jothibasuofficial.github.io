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
  var ccThemeSub = document.getElementById('cc-theme-sub');
  if (ccThemeSub) ccThemeSub.textContent = currentTheme === 'dark' ? 'Dark' : 'Light';

  var appleIcon = document.getElementById('mb-apple-icon');
  if (appleIcon) {
    appleIcon.src = currentTheme === 'dark' ? 'assets/images/macOS/apple-white.svg' : 'assets/images/macOS/apple.svg';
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
      openOrFocusWindow('terminal');
      setTimeout(function () { if (typeof termRun === 'function') termRun('neofetch'); }, 120);
      break;
    case 'sys-settings':
      if (!ccOpen && typeof toggleControlCenter === 'function') toggleControlCenter();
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
      openOrFocusWindow('finder');
      setTimeout(function () {
        var recentsRow = document.querySelector('.finder-sidebar .fs-row');
        if (recentsRow && typeof selectFSRow === 'function') selectFSRow(recentsRow, 'recents');
      }, 100);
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
      var openWins = [];
      windows.forEach(function (w) { if (!w.minimized) openWins.push(w); });
      if (openWins.length) {
        var cols = Math.ceil(Math.sqrt(openWins.length));
        var rows = Math.ceil(openWins.length / cols);
        var cellW = Math.floor((window.innerWidth - 24) / cols);
        var cellH = Math.floor((window.innerHeight - 120) / rows);
        openWins.forEach(function (w, idx) {
          var c = idx % cols;
          var r = Math.floor(idx / cols);
          w.maximized = false;
          w.el.style.left = (12 + c * cellW) + 'px';
          w.el.style.top = (36 + r * cellH) + 'px';
          w.el.style.width = (cellW - 8) + 'px';
          w.el.style.height = (cellH - 8) + 'px';
        });
      }
      break;
    case 'bring-front':
      windows.forEach(function (w) { focusWindow(w.id); });
      break;
    case 'macos-help':
      openOrFocusWindow('terminal');
      setTimeout(function () { if (typeof termRun === 'function') termRun('help'); }, 120);
      break;
    case 'shortcuts':
      if (typeof openSpotlight === 'function') openSpotlight();
      break;
    case 'about-jb':
      openOrFocusWindow('textedit');
      break;
    case 'show-sidebar':
      openOrFocusWindow('finder');
      setTimeout(function () {
        var sb = document.getElementById('finder-sidebar');
        if (sb) sb.style.display = sb.style.display === 'none' ? 'block' : 'none';
      }, 80);
      break;
    case 'show-toolbar':
      openOrFocusWindow('finder');
      setTimeout(function () {
        var tb = document.querySelector('#win-finder .finder-toolbar');
        if (tb) tb.style.display = tb.style.display === 'none' ? 'flex' : 'none';
      }, 80);
      break;
    case 'fullscreen':
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen();
      }
      break;
    case 'view-icons':
      openOrFocusWindow('finder');
      setTimeout(function () {
        var grid = document.getElementById('finder-grid');
        if (grid) { grid.style.flexDirection = 'row'; grid.style.flexWrap = 'wrap'; }
      }, 80);
      break;
    case 'view-list':
      openOrFocusWindow('finder');
      setTimeout(function () {
        var grid = document.getElementById('finder-grid');
        if (grid) { grid.style.flexDirection = 'column'; grid.style.flexWrap = 'nowrap'; }
      }, 80);
      break;
    case 'open-terminal':
      openOrFocusWindow('terminal');
      break;
    case 'get-info':
      openOrFocusWindow('textedit');
      break;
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
