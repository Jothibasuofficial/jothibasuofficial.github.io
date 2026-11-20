// ===== DOCK CONTROLLER =====
function dockMagnify(e) {
  var dock = document.getElementById('dock');
  if (!dock) return;
  var items = dock.querySelectorAll('.dock-item');
  var maxExtra = (90 - 56) / 56;
  var radius = 110;

  items.forEach(function (item) {
    var wrap = item.querySelector('.dock-icon-wrap');
    if (!wrap) return;
    var rect = wrap.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var dist = Math.abs(e.clientX - cx);
    var scale = 1 + maxExtra * Math.pow(Math.max(0, 1 - dist / radius), 2);
    item.style.setProperty('--dock-item-scale', scale.toFixed(3));
  });
}

function dockReset() {
  var dock = document.getElementById('dock');
  if (!dock) return;
  dock.querySelectorAll('.dock-item').forEach(function (item) {
    item.style.setProperty('--dock-item-scale', '1');
  });
}

function updateDockDot(id, visible) {
  var dot = document.getElementById('dot-' + id);
  if (dot) {
    if (visible) dot.classList.add('visible');
    else dot.classList.remove('visible');
  }
}

function dockBounce(id) {
  var dockItem = document.getElementById('dock-' + id);
  if (dockItem) {
    var wrap = dockItem.querySelector('.dock-icon-wrap');
    if (wrap) {
      wrap.classList.add('dock-bounce');
      setTimeout(function () {
        wrap.classList.remove('dock-bounce');
      }, 700);
    }
  }
}
