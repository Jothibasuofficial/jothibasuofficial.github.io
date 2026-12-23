/* Dragging and resizing with the pointer. */
function initWindowInteractions() {
  document.addEventListener('pointerdown', function (e) {
    var winEl = e.target.closest ? e.target.closest('.window') : null;
    if (!winEl) return;
    var id = winEl.id.replace('win-', '');
    var w = windows.get(id);
    if (!w) return;
    if (winEl.classList.contains('inactive') || parseInt(winEl.style.zIndex, 10) !== zTop) focusWindow(id);
    if (isMobileViewport()) return;

    var handle = e.target.closest('.rz');
    if (handle && !w.maximized) {
      resizeState = { id: id, dir: handle.getAttribute('data-dir'), sx: e.clientX, sy: e.clientY, rect: currentRect(w) };
      document.body.classList.add('is-dragging');
      e.preventDefault();
      return;
    }
    var dragRegion = e.target.closest('.win-drag');
    if (!dragRegion || e.target.closest('button, input, textarea, select, a, [data-nodrag], .tl-group, [contenteditable]')) return;
    if (e.button !== 0) return;
    var r = currentRect(w);
    var restoreFromMax = w.maximized || w.snapped;
    dragState = { id: id, sx: e.clientX, sy: e.clientY, rect: r, moved: false, restore: restoreFromMax, zone: null };
    e.preventDefault();
  });

  document.addEventListener('pointermove', function (e) {
    if (resizeState) { doResize(e); return; }
    if (!dragState) return;
    var w = windows.get(dragState.id);
    if (!w) { dragState = null; return; }
    var dx = e.clientX - dragState.sx, dy = e.clientY - dragState.sy;
    if (!dragState.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!dragState.moved) {
      dragState.moved = true;
      document.body.classList.add('is-dragging');
      if (dragState.restore && w.origRect) {
        // Pull the window out of maximized/snapped state, keeping the cursor proportionally placed.
        var ratio = (e.clientX - dragState.rect.x) / Math.max(1, dragState.rect.w);
        var nr = { x: e.clientX - w.origRect.w * ratio, y: dragState.rect.y, w: w.origRect.w, h: w.origRect.h };
        setWindowRect(w, nr, false);
        w.maximized = false; w.snapped = false; w.el.classList.remove('is-max');
        dragState.rect = { x: nr.x, y: nr.y, w: nr.w, h: nr.h };
        dragState.sx = e.clientX; dragState.sy = e.clientY;
        dx = 0; dy = 0;
      }
    }
    var vw = window.innerWidth, vh = window.innerHeight;
    var nx = Math.max(-dragState.rect.w + 120, Math.min(dragState.rect.x + dx, vw - 120));
    var ny = Math.max(MENUBAR_H, Math.min(dragState.rect.y + dy, vh - 60));
    w.el.style.left = Math.round(nx) + 'px';
    w.el.style.top = Math.round(ny) + 'px';
    var zone = snapZoneFor(e.clientX, e.clientY);
    if (zone !== dragState.zone) { dragState.zone = zone; showSnapPreview(zone); }
  });

  var end = function () {
    if (resizeState) { resizeState = null; document.body.classList.remove('is-dragging'); return; }
    if (!dragState) return;
    var st = dragState;
    dragState = null;
    document.body.classList.remove('is-dragging');
    showSnapPreview(null);
    if (st.moved && st.zone) snapWindow(st.id, st.zone);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);

  document.addEventListener('dblclick', function (e) {
    var region = e.target.closest ? e.target.closest('.win-drag') : null;
    if (!region || e.target.closest('button, input, textarea, select, a, [data-nodrag], .tl-group')) return;
    var winEl = region.closest('.window');
    if (winEl && !isMobileViewport()) toggleMaxWindow(winEl.id.replace('win-', ''));
  });

  window.addEventListener('resize', function () {
    var a = workArea();
    windows.forEach(function (w) {
      if (w.maximized) { setWindowRect(w, a, false); return; }
      var r = currentRect(w);
      r.w = Math.min(r.w, window.innerWidth - 8);
      r.x = Math.max(-r.w + 120, Math.min(r.x, window.innerWidth - 120));
      r.y = Math.max(MENUBAR_H, Math.min(r.y, window.innerHeight - 60));
      setWindowRect(w, r, false);
    });
  });
}
