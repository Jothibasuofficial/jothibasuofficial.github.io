/* Theme, accent, wallpaper and brightness. */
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
  var dark = mode === 'auto' ? systemPrefersDark() : mode === 'dark';
  if (dark === (currentTheme === 'dark')) { applyTheme(); return; }
  currentTheme = dark ? 'dark' : 'light';
  JB.themeSky.run(applyTheme, { dark: dark });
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
