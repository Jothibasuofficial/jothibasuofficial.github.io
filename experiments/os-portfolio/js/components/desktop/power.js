/* Lock, sleep and restart. */
/* ---------- Lock / login ---------- */
var afterUnlock = null;

function openLockScreen(cb) {
  var ls = document.getElementById('lock-screen');
  if (!ls) return;
  closeControlCenter(); closeSpotlight(); closeAllMenus(); contextMenuClose();
  afterUnlock = typeof cb === 'function' ? cb : null;
  ls.classList.remove('leaving');
  ls.classList.add('open');
  document.getElementById('lock-pass').classList.remove('typed');
  document.getElementById('lock-dots').innerHTML = '';
  updateClock();
  setTimeout(function () { var b = document.getElementById('lock-enter'); if (b) b.focus({ preventScroll: true }); }, 60);
}

function closeLockScreen() {
  var ls = document.getElementById('lock-screen');
  if (!ls || !ls.classList.contains('open') || ls.classList.contains('leaving')) return;
  var pass = document.getElementById('lock-pass'), dots = document.getElementById('lock-dots');
  pass.classList.add('typed');
  var n = 0;
  var t = setInterval(function () {
    dots.insertAdjacentHTML('beforeend', '<i></i>');
    if (++n >= 8) {
      clearInterval(t);
      ls.classList.add('leaving');
      setTimeout(function () {
        ls.classList.remove('open', 'leaving');
        unlocked = true;
        try { sessionStorage.setItem('jb-os-unlocked', '1'); } catch (e) { /* storage blocked */ }
        var cb = afterUnlock; afterUnlock = null;
        if (cb) cb();
      }, 520);
    }
  }, 38);
}

/* ---------- Sleep / restart / shut down ---------- */
function sleepScreen() {
  var p = document.getElementById('power-screen');
  p.className = 'sleep';
  p.innerHTML = '';
  var wake = function () { p.className = ''; p.removeEventListener('pointerdown', wake); document.removeEventListener('keydown', wake); openLockScreen(); };
  setTimeout(function () { p.addEventListener('pointerdown', wake); document.addEventListener('keydown', wake); }, 400);
}

function shutdownSystem() {
  var p = document.getElementById('power-screen');
  p.className = 'off';
  p.innerHTML = '<button class="power-btn" aria-label="Power on" onclick="powerOn()"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1011.2 0"/></svg></button><div class="power-hint">Click to power on</div>';
  windows.forEach(function (w) { closeWindow(w.id); });
  unlocked = false;
  try { sessionStorage.removeItem('jb-os-unlocked'); } catch (e) { /* ignore */ }
}
function powerOn() { var p = document.getElementById('power-screen'); p.className = ''; p.innerHTML = ''; runBoot(false); }
function restartSystem() { shutdownSystem(); setTimeout(powerOn, 900); }

/* ---------- Welcome sequence once unlocked ---------- */
function welcome() {
  document.body.classList.add('desktop-ready');
  showNotification('assets/images/macOS/portfolio.svg', 'Portfolio', 'Hi, I’m ' + PERSON.name, matchMedia('(hover: none)').matches ? 'Tap an app in the Dock to explore.' : 'Explore the apps in the Dock — or press ⌘K to search.');
  setTimeout(function () { if (!windows.size) openOrFocusWindow('notes', { note: 'about' }); }, 700);
}
