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
    '<button class="notif-close" onclick="dismissNotification(this)">×</button>';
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
