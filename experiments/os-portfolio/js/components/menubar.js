// ===== MENU BAR & SYSTEM MENUS =====
var openMenuEl = null;
var lastClockDay = -1, lastClockKey = '';

function pad2(x) { return x < 10 ? '0' + x : '' + x; }

function updateClock() {
  var now = new Date();
  var key = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate() + ' ' + now.getHours() + ':' + now.getMinutes();
  if (key === lastClockKey) return; // nothing visible changes between minutes: don't touch the DOM (repaints made the bar blink)
  lastClockKey = key;
  var h = now.getHours(), m = now.getMinutes();
  var h12 = h % 12 || 12;
  var ampm = h >= 12 ? 'PM' : 'AM';
  var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var el = document.getElementById('mb-clock');
  if (el) el.textContent = days[now.getDay()].slice(0, 3) + ' ' + months[now.getMonth()].slice(0, 3) + ' ' + now.getDate() + ' ' + h12 + ':' + pad2(m) + ' ' + ampm;

  var longDate = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + now.getDate();
  var set = function (id, text) { var n = document.getElementById(id); if (n) n.textContent = text; };
  set('cc-time', h12 + ':' + pad2(m));
  set('cc-date', longDate);
  set('lock-time', h12 + ':' + pad2(m));
  set('lock-date', longDate);

  if (lastClockDay !== now.getDate()) {
    lastClockDay = now.getDate();
    if (typeof renderWidgets === 'function') renderWidgets();
  }
}

function initMenuBar() {
  var items = document.querySelectorAll('.mb-item[data-menu]');
  items.forEach(function (item) {
    item.addEventListener('click', function (e) {
      if (e.target.closest('.dropdown')) return; // clicks inside a dropdown are handled by the router
      e.stopPropagation();
      if (item.classList.contains('active')) closeAllMenus();
      else openMenu(item);
    });
    // Native: once a menu is open, hovering a neighbouring title switches to it.
    item.addEventListener('mouseenter', function () {
      if (openMenuEl && !item.classList.contains('active')) openMenu(item);
    });
  });

  // Delegated so dynamically rendered items (app menu, window list) work too.
  document.addEventListener('click', function (e) {
    var it = e.target.closest ? e.target.closest('.dd-item[data-action]') : null;
    if (!it || it.classList.contains('disabled')) return;
    e.stopPropagation();
    var action = it.getAttribute('data-action');
    closeAllMenus();
    if (typeof contextMenuClose === 'function') contextMenuClose();
    handleAction(action);
  });

  // Keep focus (and text selection) in the page while using the Edit menu.
  document.querySelectorAll('.dropdown, .cm-panel').forEach(function (d) { d.addEventListener('mousedown', function (e) { e.preventDefault(); }); });

  renderAppMenu('finder');
  initStatusItems();
}
