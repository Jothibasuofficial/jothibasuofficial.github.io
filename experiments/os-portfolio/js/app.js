// ===== APPLICATION ENTRYPOINT =====
function runBoot() {
  var boot = document.getElementById('boot');
  if (!boot) return;
  setTimeout(function () {
    boot.classList.add('fade-out');
    setTimeout(function () {
      boot.style.display = 'none';
      if (typeof showNotification === 'function') {
        showNotification('🖥️', 'macOS', 'Welcome back, Jothibasu!', 'Your desktop is ready.');
      }
      setTimeout(function () {
        if (typeof openOrFocusWindow === 'function') {
          openOrFocusWindow('textedit');
        }
      }, 800);
    }, 650);
  }, 1600);
}

document.addEventListener('DOMContentLoaded', function () {
  document.documentElement.setAttribute('data-theme', 'light');

  if (typeof updateClock === 'function') {
    updateClock();
    setInterval(updateClock, 1000);
  }

  if (typeof initMenuBar === 'function') {
    initMenuBar();
  }

  if (typeof initDesktop === 'function') {
    initDesktop();
  }

  runBoot();
});
