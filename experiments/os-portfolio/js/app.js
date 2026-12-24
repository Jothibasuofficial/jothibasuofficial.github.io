// ===== APPLICATION ENTRYPOINT: boot → login → desktop =====
// Query params: ?skip=1 jumps straight to the desktop · ?app=finder|safari|notes|messages|mail|books|terminal|settings opens an app.
function runBoot(allowQuick) {
  var boot = document.getElementById('boot');
  if (!boot) return;
  var params = new URLSearchParams(window.location.search);
  var skip = params.get('skip') === '1';
  var quick = skip || (allowQuick !== false && unlocked);
  boot.style.display = 'flex';
  boot.classList.remove('fade-out', 'run');
  void boot.offsetWidth;
  if (!quick) boot.classList.add('run');

  var finish = function () {
    boot.style.display = 'none';
    if (unlocked) { welcome(); handleDeepLink(); }
    else openLockScreen(function () { welcome(); handleDeepLink(); });
  };
  setTimeout(function () {
    boot.classList.add('fade-out');
    setTimeout(finish, quick ? 120 : 600);
  }, quick ? 80 : 2300);
}

function handleDeepLink() {
  var app = new URLSearchParams(window.location.search).get('app');
  if (app && APPS[app]) setTimeout(function () { openOrFocusWindow(app); }, 400);
}

document.addEventListener('DOMContentLoaded', function () {
  var skip = new URLSearchParams(window.location.search).get('skip') === '1';
  try { unlocked = skip || sessionStorage.getItem('jb-os-unlocked') === '1'; } catch (e) { unlocked = skip; }

  initPrefs();
  // Optional overrides (handy for sharing/QA; not saved on their own): ?theme=light|dark  ?wp=aurora|dune|horizon|graphite|portrait
  var qp = new URLSearchParams(window.location.search);
  if (/^(light|dark)$/.test(qp.get('theme') || '')) { prefs.theme = qp.get('theme'); applyTheme(); }
  if (WALLPAPERS.some(function (w) { return w.id === qp.get('wp'); })) { prefs.wallpaper = qp.get('wp'); applyWallpaper(); }
  updateClock();
  setInterval(updateClock, 1000);
  initMenuBar();
  initDock();
  initControlCenter();
  initDesktop();
  if (!skip) JB.smallScreen.notice('This desktop');
  runBoot();
});
