/* The menus. */
/* ---------- Menus ---------- */
function closeAllMenus() {
  document.querySelectorAll('.dropdown.open').forEach(function (d) { d.classList.remove('open'); });
  document.querySelectorAll('.mb-item.active').forEach(function (i) { i.classList.remove('active'); });
  openMenuEl = null;
  closeStatusPop();
}

function openMenu(item) {
  var menu = document.getElementById('menu-' + item.getAttribute('data-menu'));
  if (!menu) return;
  closeAllMenus();
  menu.classList.add('open');
  item.classList.add('active');
  openMenuEl = menu;
}

function renderAppMenu(id) {
  var app = APPS[id] || APPS.finder;
  var nameEl = document.getElementById('mb-appname');
  var menu = document.getElementById('menu-app');
  if (nameEl) nameEl.firstChild.nodeValue = app.name;
  if (!menu) return;
  var isDesktop = !windows.has(id);
  menu.innerHTML =
    '<div class="dd-item" data-action="about-app:' + id + '">About ' + app.name + '</div>' +
    '<div class="dd-sep"></div>' +
    '<div class="dd-item" data-action="sys-settings">Settings… <span class="dd-shortcut">⌘,</span></div>' +
    '<div class="dd-sep"></div>' +
    '<div class="dd-item' + (isDesktop ? ' disabled' : '') + '" data-action="hide:' + id + '">Hide ' + app.name + ' <span class="dd-shortcut">⌘H</span></div>' +
    '<div class="dd-item' + (isDesktop ? ' disabled' : '') + '" data-action="quit:' + id + '">Quit ' + app.name + ' <span class="dd-shortcut">⌘Q</span></div>';
}

function updateWindowMenu() {
  var list = document.getElementById('menu-window-list');
  if (!list) return;
  var html = '';
  windows.forEach(function (w) {
    var app = APPS[w.id];
    html += '<div class="dd-item" data-action="focus:' + w.id + '"><span class="dd-check">' + (w.id === activeApp ? '✓' : '') + '</span>' + app.name + '</div>';
  });
  list.innerHTML = html ? '<div class="dd-sep"></div>' + html : '';
}
