// ===== CONTROL CENTER & NOTIFICATIONS =====
var ccOpen = false;

function toggleControlCenter() {
  var cc = document.getElementById('control-center');
  if (!cc) return;
  ccOpen = !ccOpen;
  if (ccOpen && typeof closeStatusPop === 'function') closeStatusPop();
  cc.classList.toggle('open', ccOpen);
  var btn = document.getElementById('mb-cc');
  if (btn) btn.classList.toggle('active', ccOpen);
}

function closeControlCenter() { if (ccOpen) toggleControlCenter(); }

function initControlCenter() {
  var proj = document.getElementById('cc-projects-sub');
  if (proj && typeof PROJECTS !== 'undefined') proj.textContent = PROJECTS.length + ' Production';
  var labs = document.getElementById('cc-labs-sub');
  if (labs && typeof LABS !== 'undefined') labs.textContent = LABS.length + ' Playgrounds';
}

function iconMarkup(icon) {
  if (/\.(png|jpe?g|svg|webp)$/i.test(icon || '')) return '<img src="' + icon + '" alt="">';
  return icon || '';
}

function showNotification(icon, app, title, msg) {
  var stack = document.getElementById('notification-stack');
  if (!stack) return;
  var n = document.createElement('div');
  n.className = 'notif';
  n.innerHTML =
    '<div class="notif-icon">' + iconMarkup(icon) + '</div>' +
    '<div class="notif-content">' +
      '<div class="notif-head"><span class="notif-app">' + app + '</span><span class="notif-time">now</span></div>' +
      '<div class="notif-title">' + title + '</div>' +
      '<div class="notif-msg">' + msg + '</div>' +
    '</div>' +
    '<button class="notif-close" aria-label="Dismiss" onclick="dismissNotification(this)"><svg width="8" height="8" viewBox="0 0 10 10" fill="none"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>';
  stack.appendChild(n);
  while (stack.children.length > 3) stack.removeChild(stack.firstChild);
  n._t = setTimeout(function () { dismissNotification(n.querySelector('.notif-close')); }, 5000);
  n.addEventListener('mouseenter', function () { clearTimeout(n._t); });
  n.addEventListener('mouseleave', function () { n._t = setTimeout(function () { dismissNotification(n.querySelector('.notif-close')); }, 2500); });
}

function dismissNotification(btn) {
  var notif = btn ? btn.closest('.notif') : null;
  if (!notif || notif.classList.contains('dismissing')) return;
  clearTimeout(notif._t);
  notif.classList.add('dismissing');
  setTimeout(function () { if (notif.parentNode) notif.parentNode.removeChild(notif); }, 320);
}

/* Small bottom-center HUD toast (used for "Copied", etc.) */
function showToast(text) {
  var t = document.getElementById('success-toast');
  if (!t) return;
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
}

function copyText(text, label) {
  var done = function () { showToast(label || 'Copied to clipboard'); };
  if (navigator.clipboard && window.isSecureContext !== false) {
    navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); done(); });
  } else { legacyCopy(text); done(); }
}

function legacyCopy(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) { /* ignore */ }
  document.body.removeChild(ta);
}
