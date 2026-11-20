// ===== WINDOW MANAGER ENGINE =====
var windows = new Map();
var zTop = 100;

function createWindow(id, title, width, height, offsetX, offsetY, contentFn) {
  if (windows.has(id)) {
    focusWindow(id);
    return;
  }
  var el = document.createElement('div');
  el.className = 'window';
  el.id = 'win-' + id;
  el.style.width = width + 'px';
  el.style.height = height + 'px';
  el.style.left = offsetX + 'px';
  el.style.top = (offsetY + 28) + 'px';
  el.style.zIndex = ++zTop;
  el.innerHTML =
    '<div class="win-titlebar" id="tb-' + id + '">' +
      '<div class="tl-group">' +
        '<div class="tl tl-red" onclick="closeWindow(\'' + id + '\')" title="Close"></div>' +
        '<div class="tl tl-yellow" onclick="minimizeWindow(\'' + id + '\')" title="Minimize"></div>' +
        '<div class="tl tl-green" onclick="toggleMaxWindow(\'' + id + '\')" title="Maximize"></div>' +
      '</div>' +
      '<div class="win-title">' + title + '</div>' +
      '<div class="win-ctrl-right"></div>' +
    '</div>' +
    '<div class="win-body" id="body-' + id + '">' + contentFn() + '</div>' +
    '<div class="win-resize" id="res-' + id + '"></div>';

  document.body.appendChild(el);
  windows.set(id, { id: id, el: el, minimized: false, maximized: false, origRect: null });
  setupDrag(id);
  setupResize(id);
  el.addEventListener('mousedown', function () { focusWindow(id); });
  updateDockDot(id, true);
  dockBounce(id);
  setTimeout(function () { initWindowContent(id); }, 50);
}

function initWindowContent(id) {
  if (id === 'terminal') initTerminal();
  if (id === 'contact') initContactForm();
  if (id === 'finder') initFinder();
  if (id === 'safari') initSafari();
}

function focusWindow(id) {
  windows.forEach(function (w) { w.el.classList.add('inactive'); });
  var w = windows.get(id);
  if (w) {
    w.el.classList.remove('inactive');
    w.el.style.zIndex = ++zTop;
  }
}

function closeWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  w.el.style.animation = 'windowClose 0.2s ease forwards';
  setTimeout(function () {
    if (w.el.parentNode) w.el.parentNode.removeChild(w.el);
    windows.delete(id);
    updateDockDot(id, false);
  }, 200);
}

function minimizeWindow(id) {
  var w = windows.get(id);
  if (!w || w.minimized) return;
  w.minimized = true;
  w.el.style.animation = 'windowMinimize 0.35s ease forwards';
  setTimeout(function () {
    w.el.style.display = 'none';
    w.el.style.animation = '';
  }, 350);
}

function restoreWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  w.minimized = false;
  w.el.style.display = 'flex';
  w.el.style.animation = 'windowOpen 0.25s var(--spring)';
  focusWindow(id);
}

function toggleMaxWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  if (!w.maximized) {
    w.origRect = {
      left: w.el.style.left,
      top: w.el.style.top,
      width: w.el.style.width,
      height: w.el.style.height
    };
    w.el.style.left = '0';
    w.el.style.top = '28px';
    w.el.style.width = window.innerWidth + 'px';
    w.el.style.height = (window.innerHeight - 28) + 'px';
    w.maximized = true;
  } else {
    if (w.origRect) {
      w.el.style.left = w.origRect.left;
      w.el.style.top = w.origRect.top;
      w.el.style.width = w.origRect.width;
      w.el.style.height = w.origRect.height;
    }
    w.maximized = false;
  }
  var ifrm = w.el.querySelector('iframe');
  if (ifrm) ifrm.style.pointerEvents = w.maximized ? 'none' : 'auto';
}

function openOrFocusWindow(id) {
  var w = windows.get(id);
  if (w) {
    if (w.minimized) restoreWindow(id);
    else focusWindow(id);
    return;
  }
  var configs = {
    'finder':   { title: 'Finder — Projects', w: 800, h: 540 },
    'textedit': { title: 'TextEdit — About Jothibasu', w: 680, h: 580 },
    'safari':   { title: 'Safari — jothibasuofficial.github.io', w: 900, h: 600 },
    'terminal': { title: 'Terminal — zsh', w: 700, h: 460 },
    'contact':  { title: 'Contact — Get In Touch', w: 580, h: 500 }
  };
  var c = configs[id];
  if (!c) return;
  var idx = windows.size;
  var ox = 60 + idx * 30;
  var oy = 40 + idx * 30;
  createWindow(id, c.title, c.w, c.h, ox, oy, function () {
    return getWindowContent(id);
  });
}

function getWindowContent(id) {
  if (id === 'finder') return getFinderContent();
  if (id === 'textedit') return getTextEditContent();
  if (id === 'safari') return getSafariContent();
  if (id === 'terminal') return getTerminalContent();
  if (id === 'contact') return getContactContent();
  return '';
}

function closeTopWindow() {
  var top = null, topZ = 0;
  windows.forEach(function (w) {
    var z = parseInt(w.el.style.zIndex) || 0;
    if (z > topZ) { topZ = z; top = w.id; }
  });
  if (top) closeWindow(top);
}

function minimizeTopWindow() {
  var top = null, topZ = 0;
  windows.forEach(function (w) {
    if (!w.minimized) {
      var z = parseInt(w.el.style.zIndex) || 0;
      if (z > topZ) { topZ = z; top = w.id; }
    }
  });
  if (top) minimizeWindow(top);
}

function toggleMaximize() {
  var top = null, topZ = 0;
  windows.forEach(function (w) {
    var z = parseInt(w.el.style.zIndex) || 0;
    if (z > topZ) { topZ = z; top = w.id; }
  });
  if (top) toggleMaxWindow(top);
}

function setupDrag(id) {
  var tb = document.getElementById('tb-' + id);
  var win = document.getElementById('win-' + id);
  if (!tb || !win) return;
  var dragging = false, startX, startY, startL, startT;
  var iframes = [];

  tb.addEventListener('mousedown', function (e) {
    if (e.target.closest('.tl')) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startL = parseInt(win.style.left) || 0;
    startT = parseInt(win.style.top) || 0;
    iframes = document.querySelectorAll('iframe');
    iframes.forEach(function (f) { f.style.pointerEvents = 'none'; });
    document.body.style.cursor = 'grabbing';
    focusWindow(id);
    e.preventDefault();
  });

  document.addEventListener('mousemove', function (e) {
    if (!dragging) return;
    var nx = startL + (e.clientX - startX);
    var ny = startT + (e.clientY - startY);
    nx = Math.max(0, Math.min(nx, window.innerWidth - 100));
    ny = Math.max(28, Math.min(ny, window.innerHeight - 40));
    win.style.left = nx + 'px';
    win.style.top = ny + 'px';
  });

  document.addEventListener('mouseup', function () {
    if (!dragging) return;
    dragging = false;
    iframes.forEach(function (f) { f.style.pointerEvents = 'auto'; });
    document.body.style.cursor = '';
  });
}

function setupResize(id) {
  var handle = document.getElementById('res-' + id);
  var win = document.getElementById('win-' + id);
  if (!handle || !win) return;
  var resizing = false, startX, startY, startW, startH;

  handle.addEventListener('mousedown', function (e) {
    resizing = true;
    startX = e.clientX;
    startY = e.clientY;
    startW = win.offsetWidth;
    startH = win.offsetHeight;
    var iframes = document.querySelectorAll('iframe');
    iframes.forEach(function (f) { f.style.pointerEvents = 'none'; });
    e.preventDefault();
    e.stopPropagation();
  });

  document.addEventListener('mousemove', function (e) {
    if (!resizing) return;
    var nw = Math.max(400, startW + (e.clientX - startX));
    var nh = Math.max(300, startH + (e.clientY - startY));
    win.style.width = nw + 'px';
    win.style.height = nh + 'px';
  });

  document.addEventListener('mouseup', function () {
    if (!resizing) return;
    resizing = false;
    var iframes = document.querySelectorAll('iframe');
    iframes.forEach(function (f) { f.style.pointerEvents = 'auto'; });
  });
}
