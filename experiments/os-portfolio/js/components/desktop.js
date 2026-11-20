// ===== DESKTOP CONTROLLER =====
function selectDesktopIcon(el) {
  document.querySelectorAll('.di-item').forEach(function (d) {
    d.classList.remove('selected');
  });
  el.classList.add('selected');
}

function deselectAllDesktopIcons() {
  document.querySelectorAll('.di-item').forEach(function (d) {
    d.classList.remove('selected');
  });
}

function showContextMenu(e) {
  e.preventDefault();
  var cm = document.getElementById('context-menu');
  if (!cm) return;
  cm.style.left = Math.min(e.clientX, window.innerWidth - 220) + 'px';
  cm.style.top = Math.min(e.clientY, window.innerHeight - 200) + 'px';
  cm.classList.add('open');
}

function contextMenuClose() {
  var cm = document.getElementById('context-menu');
  if (cm) cm.classList.remove('open');
}

function openLockScreen() {
  var ls = document.getElementById('lock-screen');
  if (ls) ls.classList.add('open');
}

function closeLockScreen() {
  var ls = document.getElementById('lock-screen');
  if (ls) ls.classList.remove('open');
}

function bootAnimation() {
  var boot = document.getElementById('boot');
  if (!boot) return;
  boot.style.display = 'flex';
  boot.style.opacity = '1';
  boot.classList.remove('fade-out');

  var bar = document.getElementById('boot-bar');
  if (bar) {
    bar.style.width = '0';
    void bar.offsetWidth;
    bar.style.animation = 'none';
    setTimeout(function () {
      bar.style.animation = 'bootProgress 1s ease 0.1s forwards';
      setTimeout(function () {
        boot.classList.add('fade-out');
        setTimeout(function () { boot.style.display = 'none'; }, 650);
      }, 1200);
    }, 50);
  }
}

function initDesktop() {
  document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    if (e.target.closest('.window') || e.target.closest('#dock') || e.target.closest('#menubar')) return;
    showContextMenu(e);
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.mb-item') && !e.target.closest('.dropdown')) {
      if (typeof closeAllMenus === 'function') closeAllMenus();
    }
    if (!e.target.closest('#control-center') && !e.target.closest('#mb-cc') && typeof ccOpen !== 'undefined' && ccOpen) {
      if (typeof toggleControlCenter === 'function') toggleControlCenter();
    }
    if (!e.target.closest('#desktop-icons') && !e.target.closest('.dock-item')) {
      deselectAllDesktopIcons();
    }
    contextMenuClose();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (typeof closeAllMenus === 'function') closeAllMenus();
      if (typeof spotlightOpen !== 'undefined' && spotlightOpen && typeof closeSpotlight === 'function') closeSpotlight();
      contextMenuClose();
      if (typeof ccOpen !== 'undefined' && ccOpen && typeof toggleControlCenter === 'function') toggleControlCenter();
    }
    var isMod = e.metaKey || e.ctrlKey;
    if (isMod && (e.code === 'Space' || e.key === '/')) {
      e.preventDefault();
      if (typeof openSpotlight === 'function') openSpotlight();
    }
    if (isMod && e.key === 'w') {
      e.preventDefault();
      if (typeof closeTopWindow === 'function') closeTopWindow();
    }
    if (isMod && e.key === 'm') {
      e.preventDefault();
      if (typeof minimizeTopWindow === 'function') minimizeTopWindow();
    }
    if (isMod && e.key === 'n') {
      e.preventDefault();
      if (typeof openOrFocusWindow === 'function') openOrFocusWindow('finder');
    }
  });

  var desktop = document.getElementById('desktop');
  if (desktop) {
    desktop.addEventListener('click', function (e) {
      if (e.target === this || e.target.id === 'wallpaper' || e.target.id === 'desktop-layer') {
        deselectAllDesktopIcons();
        if (typeof closeAllMenus === 'function') closeAllMenus();
      }
    });
  }
}
