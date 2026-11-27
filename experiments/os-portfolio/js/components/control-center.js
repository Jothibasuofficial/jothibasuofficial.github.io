// ===== CONTROL CENTER & NOTIFICATIONS =====
var ccOpen = false;

function toggleControlCenter() {
  var cc = document.getElementById('control-center');
  if (!cc) return;
  ccOpen = !ccOpen;
  if (ccOpen) cc.classList.add('open');
  else cc.classList.remove('open');
}

function toggleCCTile(id) {
  var tile = document.getElementById(id);
  if (tile) tile.classList.toggle('on');
}

function setWallpaperBrightness(val) {
  var wp = document.getElementById('wallpaper');
  if (wp) {
    wp.style.filter = 'brightness(' + (val / 100).toFixed(2) + ')';
  }
}

function showNotification(icon, app, title, msg) {
  var stack = document.getElementById('notification-stack');
  if (!stack) return;
  var n = document.createElement('div');
  n.className = 'notif';
  n.innerHTML = '<div class="notif-icon">' + icon + '</div>' +
    '<div class="notif-content">' +
      '<div class="notif-app">' + app + '</div>' +
      '<div class="notif-title">' + title + '</div>' +
      '<div class="notif-msg">' + msg + '</div>' +
    '</div>' +
    '<button class="notif-close" onclick="dismissNotification(this)" title="Dismiss"><svg width="8" height="8" viewBox="0 0 10 10" fill="none"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>';
  stack.appendChild(n);
  while (stack.children.length > 3) {
    stack.removeChild(stack.firstChild);
  }
  setTimeout(function () {
    dismissNotification(n.querySelector('.notif-close'));
  }, 4000);
}

function dismissNotification(btn) {
  var notif = btn ? btn.closest('.notif') : null;
  if (!notif || notif.classList.contains('dismissing')) return;
  notif.classList.add('dismissing');
  setTimeout(function () {
    if (notif.parentNode) notif.parentNode.removeChild(notif);
  }, 300);
}
