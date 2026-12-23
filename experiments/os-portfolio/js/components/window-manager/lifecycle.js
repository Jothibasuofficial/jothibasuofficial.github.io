/* Opening, focusing and closing windows. */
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

/* ---------- Active app / menus / cycling ---------- */
function setActiveApp(id) {
  activeApp = id;
  if (typeof renderAppMenu === 'function') renderAppMenu(id);
  var dock = document.querySelectorAll('.dock-item');
  dock.forEach(function (d) { d.classList.toggle('is-active', d.id === 'dock-' + id && windows.has(id)); });
  if (typeof updateWindowMenu === 'function') updateWindowMenu();
}
