/* What every menu item does. */
/* ---------- Action router ---------- */
function handleAction(action) {
  var param = null;
  var ix = action.indexOf(':');
  if (ix > -1) { param = action.slice(ix + 1); action = action.slice(0, ix); }

  switch (action) {
    case 'about-mac': openOrFocusWindow('settings', { pane: 'about' }); break;
    case 'about-app':
      if (param === 'finder' || !APPS[param]) openOrFocusWindow('settings', { pane: 'about' });
      else openOrFocusWindow('notes', { note: 'about' });
      break;
    case 'sys-settings': openOrFocusWindow('settings'); break;
    case 'toggle-theme': toggleTheme(); break;
    case 'sleep': sleepScreen(); break;
    case 'restart': restartSystem(); break;
    case 'shutdown': shutdownSystem(); break;
    case 'lock': openLockScreen(); break;
    case 'main-portfolio': goClassic(); break;
    case 'new-finder': openOrFocusWindow('finder'); break;
    case 'new-tab': openOrFocusWindow('safari', { newTab: true }); break;
    case 'close-win': closeTopWindow(); break;
    case 'close-all': windows.forEach(function (w) { closeWindow(w.id); }); break;
    case 'minimize-win': minimizeTopWindow(); break;
    case 'zoom-win': toggleMaximize(); break;
    case 'tile-win': tileAllWindows(); break;
    case 'bring-front': windows.forEach(function (w) { if (w.minimized) restoreWindow(w.id); else focusWindow(w.id); }); break;
    case 'macos-help':
      openOrFocusWindow('terminal');
      setTimeout(function () { if (typeof termRun === 'function') termRun('help'); }, 160);
      break;
    case 'shortcuts': showShortcuts(); break;
    case 'about-jb': openOrFocusWindow('notes', { note: 'about' }); break;
    case 'show-sidebar': openOrFocusWindow('finder', { toggle: 'sidebar' }); break;
    case 'view-icons': openOrFocusWindow('finder', { view: 'icons' }); break;
    case 'view-list': openOrFocusWindow('finder', { view: 'list' }); break;
    case 'view-gallery': openOrFocusWindow('finder', { view: 'gallery' }); break;
    case 'fullscreen':
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      break;
    case 'open-terminal': openOrFocusWindow('terminal'); break;
    case 'get-info': openOrFocusWindow('notes', { note: 'about' }); break;
    case 'change-wallpaper':
      var wp = cycleWallpaper();
      showNotification('assets/images/macOS/setings.png', 'System Settings', 'Wallpaper changed', wp.name);
      break;
    case 'open': openOrFocusWindow(param); break;
    case 'focus': openOrFocusWindow(param); break;
    case 'hide': hideApp(param); break;
    case 'quit': quitApp(param); break;
    case 'edit':
      try { document.execCommand(param); } catch (e) { /* unsupported */ }
      break;
    case 'resume': window.open(PERSON.resume, '_blank'); break;
  }
}
