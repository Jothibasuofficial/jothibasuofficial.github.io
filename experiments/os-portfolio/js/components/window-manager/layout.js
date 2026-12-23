/* Zooming, snapping and tiling. */
function workArea() {
  // Area between the menu bar and the top of the dock.
  return { x: 0, y: MENUBAR_H, w: window.innerWidth, h: window.innerHeight - MENUBAR_H - dockReserve() + 12 };
}

function setWindowRect(w, r, animate) {
  var el = w.el;
  if (animate) {
    el.classList.add('animating');
    clearTimeout(w._animT);
    w._animT = setTimeout(function () { el.classList.remove('animating'); }, 380);
  }
  el.style.left = Math.round(r.x) + 'px';
  el.style.top = Math.round(r.y) + 'px';
  el.style.width = Math.round(r.w) + 'px';
  el.style.height = Math.round(r.h) + 'px';
}

function currentRect(w) {
  return { x: parseInt(w.el.style.left, 10) || 0, y: parseInt(w.el.style.top, 10) || 0, w: w.el.offsetWidth, h: w.el.offsetHeight };
}

function toggleMaxWindow(id) {
  var w = windows.get(id);
  if (!w) return;
  if (!w.maximized && !w.snapped) {
    w.origRect = currentRect(w);
    var a = workArea();
    setWindowRect(w, { x: a.x, y: a.y, w: a.w, h: a.h }, true);
    w.maximized = true;
    w.el.classList.add('is-max');
  } else {
    if (w.origRect) setWindowRect(w, w.origRect, true);
    w.maximized = false;
    w.snapped = false;
    w.el.classList.remove('is-max');
  }
  focusWindow(id);
}

function snapWindow(id, zone) {
  var w = windows.get(id);
  if (!w) return;
  var a = workArea();
  if (!w.maximized && !w.snapped) w.origRect = currentRect(w);
  if (zone === 'top') { setWindowRect(w, a, true); w.maximized = true; w.snapped = false; w.el.classList.add('is-max'); return; }
  var half = Math.floor(a.w / 2);
  setWindowRect(w, zone === 'left' ? { x: a.x + 6, y: a.y + 6, w: half - 9, h: a.h - 12 } : { x: a.x + half + 3, y: a.y + 6, w: half - 9, h: a.h - 12 }, true);
  w.snapped = true;
  w.maximized = false;
  w.el.classList.remove('is-max');
}

function snapZoneFor(x, y) {
  if (isMobileViewport()) return null;
  if (y <= MENUBAR_H + 4) return 'top';
  if (x <= 6) return 'left';
  if (x >= window.innerWidth - 7) return 'right';
  return null;
}

function showSnapPreview(zone) {
  var p = document.getElementById('snap-preview');
  if (!p) return;
  if (!zone) { p.classList.remove('show'); return; }
  var a = workArea(), half = Math.floor(a.w / 2), r;
  if (zone === 'top') r = { x: a.x + 6, y: a.y + 6, w: a.w - 12, h: a.h - 12 };
  else if (zone === 'left') r = { x: a.x + 6, y: a.y + 6, w: half - 9, h: a.h - 12 };
  else r = { x: a.x + half + 3, y: a.y + 6, w: half - 9, h: a.h - 12 };
  p.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;';
  p.classList.add('show');
}
function toggleMaximize() { var t = topWindowId(); if (t) toggleMaxWindow(t); }

function tileAllWindows() {
  var open = [];
  windows.forEach(function (w) { if (!w.minimized) open.push(w); });
  if (!open.length) return;
  var a = workArea();
  var cols = Math.ceil(Math.sqrt(open.length));
  var rows = Math.ceil(open.length / cols);
  var cw = Math.floor((a.w - 12) / cols), ch = Math.floor((a.h - 12) / rows);
  open.forEach(function (w, i) {
    w.maximized = false; w.snapped = false; w.el.classList.remove('is-max');
    setWindowRect(w, { x: a.x + 6 + (i % cols) * cw, y: a.y + 6 + Math.floor(i / cols) * ch, w: cw - 6, h: ch - 6 }, true);
  });
}
