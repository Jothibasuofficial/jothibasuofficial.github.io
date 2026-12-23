/* Safari: the page area. */
/* ---------- Rendering ---------- */
function safariRender(forceReload) {
  var view = document.getElementById('sf-view');
  if (!view) return;
  var t = safariCur();
  var r = safariResolve(t.hist[t.hi]);
  t.title = r.kind === 'start' ? 'Start Page' : r.kind === 'frame' ? r.title : r.kind === 'external' ? r.site.title : 'Search';

  // tab strip
  var tabs = document.getElementById('sf-tabs');
  tabs.classList.toggle('single', sf.tabs.length === 1);
  tabs.innerHTML = sf.tabs.map(function (x) {
    return '<div class="sf-tab' + (x.id === sf.cur ? ' on' : '') + '" onclick="safariSelectTab(' + x.id + ')"><span class="sf-tab-t">' + esc(x.title) + '</span><button aria-label="Close tab" onclick="safariCloseTab(' + x.id + ',event)">' + sym('xmark', 9) + '</button></div>';
  }).join('');

  // address bar
  var input = document.getElementById('sf-input');
  var shown = r.kind === 'start' ? '' : r.kind === 'search' ? r.q : r.key;
  if (input && document.activeElement !== input) input.value = shown;
  var lock = document.getElementById('sf-lock');
  if (lock) lock.innerHTML = r.kind === 'start' || r.kind === 'search' ? sym('search', 12) : sym('lock', 11);
  document.getElementById('sf-back').disabled = t.hi <= 0;
  document.getElementById('sf-fwd').disabled = t.hi >= t.hist.length - 1;
  document.getElementById('sf-reload').style.display = r.kind === 'frame' ? '' : 'none';
  var win = document.getElementById('win-safari');
  if (win) win.setAttribute('aria-label', 'Safari — ' + t.title);

  // page
  var page = view.querySelector('.sf-page');
  if (!page) { page = document.createElement('div'); page.className = 'sf-page'; view.appendChild(page); }
  var key = t.id + '|' + t.hist[t.hi] + '|' + t.hi;
  if (page.getAttribute('data-key') === key && !forceReload) return;
  page.setAttribute('data-key', key);
  page.className = 'sf-page k-' + r.kind;
  if (r.kind === 'start') page.innerHTML = safariStart();
  else if (r.kind === 'frame') {
    page.innerHTML = '<iframe class="sf-frame" title="' + esc(r.title) + '" src="' + r.src + '" onload="safariLoaded(this)"></iframe><div class="sf-loading" id="sf-loading"><i></i></div>';
    safariProgress(true);
  } else if (r.kind === 'external') page.innerHTML = safariExternal(r);
  else page.innerHTML = safariSearch(r);
  page.scrollTop = 0;
}

function safariProgress(on) {
  var p = document.getElementById('sf-progress');
  if (!p) return;
  p.classList.remove('run', 'done');
  void p.offsetWidth;
  p.classList.add(on ? 'run' : 'done');
}

function safariLoaded(frame) {
  var l = document.getElementById('sf-loading');
  if (l) l.remove();
  safariProgress(false);
  try {
    var d = frame.contentDocument;
    var t = safariCur();
    if (d && d.title && t) {
      t.title = d.title.replace(/\s*\|.*$/, '') || t.title;
      var tabEl = document.querySelector('#sf-tabs .sf-tab.on .sf-tab-t');
      if (tabEl) tabEl.textContent = t.title;
    }
  } catch (e) { /* cross-origin or file:// — keep the known title */ }
}
