/* Minimizing to the Dock and back. */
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

function hideApp(id) { if (windows.has(id)) minimizeWindow(id); }
function quitApp(id) { if (windows.has(id)) closeWindow(id); }

function closeTopWindow() { var t = topWindowId(); if (t) closeWindow(t); }
function minimizeTopWindow() { var t = topWindowId(); if (t) minimizeWindow(t); }

function cycleWindows() {
  var list = [];
  windows.forEach(function (w) { list.push(w); });
  if (list.length < 2) return;
  list.sort(function (a, b) { return (parseInt(a.el.style.zIndex, 10) || 0) - (parseInt(b.el.style.zIndex, 10) || 0); });
  var back = list[0];
  if (back.minimized) restoreWindow(back.id); else focusWindow(back.id);
}
