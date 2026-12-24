// ===== SYSTEM PREFERENCES (theme, accent, wallpaper, brightness, dock) =====
// Single source of truth. Settings app, Control Center, Terminal & Spotlight all call into here.
// View preference shared with the classic site ('os' | 'classic')
function goClassic() {
  try { localStorage.setItem('jb-view', 'classic'); } catch (e) {}
  window.location.href = JB.address.page('../../?view=classic');
}
var PREFS_KEY = 'jb-os-prefs-v3';
var DEFAULT_PREFS = { theme: 'auto', wallpaper: 'portrait', accent: 'blue', brightness: 100, dockSize: 56, dockMag: true };
var prefs = {};
var currentTheme = 'light'; // effective theme after resolving "auto"

var ACCENTS = {
  blue:     { name: 'Blue',     hex: '#007AFF' },
  purple:   { name: 'Purple',   hex: '#AF52DE' },
  pink:     { name: 'Pink',     hex: '#FF2D55' },
  red:      { name: 'Red',      hex: '#FF453A' },
  orange:   { name: 'Orange',   hex: '#FF9500' },
  yellow:   { name: 'Yellow',   hex: '#E5B800' },
  green:    { name: 'Green',    hex: '#30B94D' },
  graphite: { name: 'Graphite', hex: '#7D7D85' }
};

var WALLPAPERS = [
  { id: 'aurora',   name: 'Aurora' },
  { id: 'dune',     name: 'Dune' },
  { id: 'horizon',  name: 'Horizon' },
  { id: 'graphite', name: 'Graphite' },
  { id: 'portrait', name: 'Portrait' }
];

function loadPrefs() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}; } catch (e) { saved = {}; }
  prefs = {};
  Object.keys(DEFAULT_PREFS).forEach(function (k) { prefs[k] = saved.hasOwnProperty(k) ? saved[k] : DEFAULT_PREFS[k]; });
}

function savePrefs() {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* storage may be blocked on file:// */ }
}

function applyDockPrefs() {
  document.documentElement.style.setProperty('--dock-size', prefs.dockSize + 'px');
}

function setDockSize(px) {
  prefs.dockSize = Math.max(40, Math.min(72, parseInt(px, 10) || 56));
  savePrefs();
  applyDockPrefs();
}

function setDockMagnify(on) {
  prefs.dockMag = !!on;
  savePrefs();
  if (typeof dockReset === 'function') dockReset();
}

function initPrefs() {
  loadPrefs();
  applyAccent();
  applyWallpaper();
  applyDockPrefs();
  applyTheme();
  applyBrightness();
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function () { if (prefs.theme === 'auto') applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
}
