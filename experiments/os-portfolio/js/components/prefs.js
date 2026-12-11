// ===== SYSTEM PREFERENCES (theme, accent, wallpaper, brightness, dock) =====
// Single source of truth. Settings app, Control Center, Terminal & Spotlight all call into here.
// View preference shared with the classic site ('os' | 'classic')
function goClassic() {
  try { localStorage.setItem('jb-view', 'classic'); } catch (e) {}
  window.location.href = '../../index.html?view=classic';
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

function systemPrefersDark() {
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function applyTheme() {
  currentTheme = prefs.theme === 'auto' ? (systemPrefersDark() ? 'dark' : 'light') : prefs.theme;
  document.documentElement.setAttribute('data-theme', currentTheme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', currentTheme === 'dark' ? '#101014' : '#e9ecf5');

  var label = document.getElementById('theme-label');
  if (label) label.textContent = currentTheme === 'dark' ? 'Dark' : 'Light';
  var ccSub = document.getElementById('cc-theme-sub');
  if (ccSub) ccSub.textContent = currentTheme === 'dark' ? 'Dark' : 'Light';
  var ccDark = document.getElementById('cc-dark');
  if (ccDark) ccDark.classList.toggle('on', currentTheme === 'dark');
  var apple = document.getElementById('mb-apple-icon');
  if (apple) apple.src = 'assets/images/macOS/' + (currentTheme === 'dark' ? 'apple-white.svg' : 'apple.svg');

  if (typeof refreshSettingsUI === 'function') refreshSettingsUI();
}

function setThemePref(mode) {
  prefs.theme = mode;
  savePrefs();
  applyTheme();
}

function toggleTheme() {
  setThemePref(currentTheme === 'dark' ? 'light' : 'dark');
}

function applyAccent() {
  var a = ACCENTS[prefs.accent] || ACCENTS.blue;
  var root = document.documentElement.style;
  root.setProperty('--accent', a.hex);
  root.setProperty('--selected-bg', a.hex);
}

function setAccent(key) {
  if (!ACCENTS[key]) return;
  prefs.accent = key;
  savePrefs();
  applyAccent();
  if (typeof refreshSettingsUI === 'function') refreshSettingsUI();
}

function applyWallpaper() {
  var wp = document.getElementById('wallpaper');
  if (wp) wp.setAttribute('data-wp', prefs.wallpaper);
  document.documentElement.setAttribute('data-wp', prefs.wallpaper);
}

function setWallpaper(id) {
  if (!WALLPAPERS.some(function (w) { return w.id === id; })) return false;
  prefs.wallpaper = id;
  savePrefs();
  applyWallpaper();
  if (typeof refreshSettingsUI === 'function') refreshSettingsUI();
  return true;
}

function cycleWallpaper() {
  var idx = WALLPAPERS.findIndex(function (w) { return w.id === prefs.wallpaper; });
  var next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
  setWallpaper(next.id);
  return next;
}

function applyBrightness() {
  var dim = document.getElementById('brightness-veil');
  var v = Math.max(40, Math.min(100, prefs.brightness));
  if (dim) dim.style.opacity = ((100 - v) / 100 * 0.85).toFixed(3);
  document.querySelectorAll('.js-brightness').forEach(function (el) { el.value = v; });
}

function setBrightness(v) {
  prefs.brightness = parseInt(v, 10) || 100;
  savePrefs();
  applyBrightness();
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
