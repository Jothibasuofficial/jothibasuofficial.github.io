// ===== DOCK CONTROLLER =====
// Parabolic magnification: each icon scales by its distance from the cursor.
var dockRaf = 0;

function dockMagnify(e) {
  if (typeof prefs !== 'undefined' && !prefs.dockMag) return;
  var x = e.clientX;
  if (dockRaf) cancelAnimationFrame(dockRaf);
  dockRaf = requestAnimationFrame(function () {
    var dock = document.getElementById('dock');
    if (!dock) return;
    var maxScale = 1.7, radius = 120;
    dock.querySelectorAll('.dock-item').forEach(function (item) {
      var wrap = item.querySelector('.dock-icon-wrap');
      if (!wrap) return;
      var rect = item.getBoundingClientRect();
      var dist = Math.abs(x - (rect.left + rect.width / 2));
      var t = Math.max(0, 1 - dist / radius);
      // cosine falloff feels closer to the real dock than a quadratic
      var scale = 1 + (maxScale - 1) * (Math.cos((1 - t) * Math.PI) + 1) / 2 * (t > 0 ? 1 : 0);
      item.style.setProperty('--dock-item-scale', scale.toFixed(3));
    });
  });
}

function dockReset() {
  if (dockRaf) cancelAnimationFrame(dockRaf);
  var dock = document.getElementById('dock');
  if (!dock) return;
  dock.querySelectorAll('.dock-item').forEach(function (item) { item.style.setProperty('--dock-item-scale', '1'); });
}

function updateDockDot(id, visible) {
  var dot = document.getElementById('dot-' + id);
  if (dot) dot.classList.toggle('visible', !!visible);
  var item = document.getElementById('dock-' + id);
  if (item && !visible) item.classList.remove('is-minimized', 'is-active');
}

function dockBounce(id) {
  var item = document.getElementById('dock-' + id);
  var wrap = item && item.querySelector('.dock-icon-wrap');
  if (!wrap) return;
  wrap.classList.remove('dock-bounce');
  void wrap.offsetWidth;
  wrap.classList.add('dock-bounce');
  setTimeout(function () { wrap.classList.remove('dock-bounce'); }, 900);
}

function initDock() {
  var dock = document.getElementById('dock');
  if (!dock) return;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    dock.addEventListener('mousemove', dockMagnify);
    dock.addEventListener('mouseleave', dockReset);
  }
}
