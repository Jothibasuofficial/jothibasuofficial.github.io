// ===== SYSTEM SETTINGS =====
var settingsState = { pane: 'appearance' };
var SETTINGS_PANES = [
  { id: 'appearance', label: 'Appearance', sym: 'paint',   c: '#0A84FF' },
  { id: 'wallpaper',  label: 'Wallpaper',  sym: 'sun',     c: '#30B94D' },
  { id: 'dock',       label: 'Desktop & Dock', sym: 'dock', c: '#5E5CE6' },
  { id: 'displays',   label: 'Displays',   sym: 'display', c: '#FF9F0A' },
  { id: 'about',      label: 'About',      sym: 'info',    c: '#8E8E93' }
];

function getSettingsContent() {
  return '<div class="st-side">' +
      '<div class="st-side-top win-drag"></div>' +
      '<button class="st-profile" onclick="openOrFocusWindow(\'notes\',{note:\'about\'})"><img src="' + PERSON.avatar + '" alt=""><span><b>' + PERSON.name + '</b><i>' + PERSON.role + '</i></span></button>' +
      '<div class="st-list">' + SETTINGS_PANES.map(function (p) {
        return '<button class="st-row" data-pane="' + p.id + '" onclick="settingsGo(\'' + p.id + '\')"><span class="st-ico" style="background:' + p.c + '">' + sym(p.sym, 13) + '</span>' + p.label + '</button>';
      }).join('') + '</div>' +
    '</div>' +
    '<div class="st-main"><div class="st-bar win-drag"><button class="tb-btn" aria-label="Back" onclick="settingsGo(\'appearance\')">' + sym('chevL') + '</button><div class="st-bar-title" id="st-title">Appearance</div></div>' +
    '<div class="st-page" id="st-page"></div></div>';
}

function initSettings(el, opts) { settingsGo((opts && opts.pane) || settingsState.pane || 'appearance'); }
function settingsOpen(o) { if (o && o.pane) settingsGo(o.pane); }

function settingsGo(id) {
  var meta = SETTINGS_PANES.find(function (p) { return p.id === id; }) || SETTINGS_PANES[0];
  settingsState.pane = meta.id;
  var page = document.getElementById('st-page');
  if (!page) return;
  document.querySelectorAll('.st-row').forEach(function (r) { r.classList.toggle('selected', r.getAttribute('data-pane') === meta.id); });
  document.getElementById('st-title').textContent = meta.label;
  var fn = { appearance: stAppearance, wallpaper: stWallpaper, dock: stDock, displays: stDisplays, about: stAbout }[meta.id];
  page.innerHTML = '<div class="fade-in">' + fn() + '</div>';
  page.scrollTop = 0;
  refreshSettingsUI();
}

function stAppearance() {
  var card = function (mode, label) {
    return '<button class="ap-card" data-theme-pref="' + mode + '" onclick="setThemePref(\'' + mode + '\')"><div class="ap-prev ap-' + mode + '"><i></i><i></i><i></i><b></b></div><span>' + label + '</span></button>';
  };
  return '<div class="st-group"><div class="st-label">Appearance</div><div class="ap-row">' + card('light', 'Light') + card('dark', 'Dark') + card('auto', 'Auto') + '</div></div>' +
    '<div class="st-group"><div class="st-item"><div><b>Accent color</b><small>Applies to buttons, selections and highlights</small></div>' +
      '<div class="swatches">' + Object.keys(ACCENTS).map(function (k) { return '<button class="sw" data-accent="' + k + '" title="' + ACCENTS[k].name + '" aria-label="' + ACCENTS[k].name + '" style="--c:' + ACCENTS[k].hex + '" onclick="setAccent(\'' + k + '\')"></button>'; }).join('') + '</div></div></div>';
}

function stWallpaper() {
  return '<div class="st-group"><div class="wp-current wp-art" id="wp-current" data-wp="' + prefs.wallpaper + '"><span id="wp-current-name"></span></div></div>' +
    '<div class="st-group"><div class="st-label">Wallpapers</div><div class="wp-grid">' + WALLPAPERS.map(function (w) {
      return '<button class="wp-item" data-wp-id="' + w.id + '" onclick="setWallpaper(\'' + w.id + '\')"><div class="wp-thumb wp-art" data-wp="' + w.id + '"></div><span>' + w.name + '</span></button>';
    }).join('') + '</div></div><p class="st-note">Aurora, Dune, Horizon and Graphite adapt to Light and Dark appearance.</p>';
}

function stDock() {
  return '<div class="st-group">' +
    '<div class="st-item"><div><b>Size</b></div><div class="st-ctl"><small>Small</small><input type="range" min="40" max="72" step="1" value="' + prefs.dockSize + '" class="slider" oninput="setDockSize(this.value)"><small>Large</small></div></div>' +
    '<div class="st-item"><div><b>Magnification</b><small>Icons grow as the pointer moves across the Dock</small></div><button class="switch" id="sw-mag" role="switch" aria-checked="' + prefs.dockMag + '" onclick="setDockMagnify(!prefs.dockMag);refreshSettingsUI()"><i></i></button></div>' +
    '</div>';
}

function stDisplays() {
  return '<div class="st-group"><div class="st-item"><div><b>Brightness</b><small>Dims the whole desktop</small></div><div class="st-ctl"><span class="sun-s">' + sym('sun', 12) + '</span><input type="range" min="40" max="100" value="' + prefs.brightness + '" class="slider js-brightness" oninput="setBrightness(this.value)"><span class="sun-l">' + sym('sun', 17) + '</span></div></div></div>' +
    '<div class="st-group"><div class="st-item"><div><b>Resolution</b><small>Matches your browser window</small></div><span class="st-val">' + window.innerWidth + ' × ' + window.innerHeight + '</span></div></div>';
}

function stAbout() {
  var apps = Object.keys(APPS).filter(function (k) { return k !== 'textedit'; }).length;
  return '<div class="ab-card"><img src="assets/images/macOS/apple.svg" class="ab-logo" alt="">' +
    '<h2>Jothibasu’s Portfolio</h2><div class="ab-ver">macOS-inspired · Liquid Glass</div>' +
    '<dl><dt>Designer & engineer</dt><dd>' + PERSON.name + '</dd><dt>Role</dt><dd>' + PERSON.role + '</dd><dt>Applications</dt><dd>' + apps + '</dd><dt>Projects</dt><dd>' + PROJECTS.length + ' production · ' + LABS.length + ' playgrounds</dd><dt>Built with</dt><dd>Vanilla HTML, CSS &amp; JavaScript — zero dependencies</dd></dl>' +
    '<div class="row"><button class="btn btn-primary" onclick="handleAction(\'main-portfolio\')">Switch to Classic View</button><button class="btn" onclick="handleAction(\'resume\')">Resume</button></div></div>' +
    '<p class="st-note">Tip: press <kbd>⌘</kbd><kbd>K</kbd> or <kbd>/</kbd> for Spotlight, and <kbd>⌃</kbd><kbd>⌘</kbd><kbd>Q</kbd> to lock the screen.</p>';
}

function refreshSettingsUI() {
  document.querySelectorAll('[data-theme-pref]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-theme-pref') === prefs.theme); });
  document.querySelectorAll('[data-accent]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-accent') === prefs.accent); });
  document.querySelectorAll('[data-wp-id]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-wp-id') === prefs.wallpaper); });
  var cur = document.getElementById('wp-current');
  if (cur) { cur.setAttribute('data-wp', prefs.wallpaper); var n = WALLPAPERS.find(function (w) { return w.id === prefs.wallpaper; }); var nm = document.getElementById('wp-current-name'); if (nm && n) nm.textContent = n.name; }
  var sw = document.getElementById('sw-mag');
  if (sw) { sw.setAttribute('aria-checked', String(!!prefs.dockMag)); sw.classList.toggle('on', !!prefs.dockMag); }
}
