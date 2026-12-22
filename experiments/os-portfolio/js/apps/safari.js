// ===== SAFARI =====
// Tabs, per-tab history, Start Page. Same-origin pages (main portfolio, playgrounds) render in an iframe.
// External sites usually forbid framing, so they get a native preview page with "Open in New Tab".
var sf = { tabs: [], cur: null, next: 1 };

function getSafariContent() {
  return '<div class="sf-top">' +
      '<div class="sf-bar win-drag">' +
        '<div class="sf-nav" data-nodrag>' +
          '<button class="tb-btn" id="sf-back" aria-label="Back" onclick="safariBack()">' + sym('chevL') + '</button>' +
          '<button class="tb-btn" id="sf-fwd" aria-label="Forward" onclick="safariForward()">' + sym('chevR') + '</button>' +
        '</div>' +
        '<form class="sf-url" data-nodrag onsubmit="safariSubmit(event)">' +
          '<span class="sf-lock" id="sf-lock">' + sym('search', 12) + '</span>' +
          '<input id="sf-input" placeholder="Search or enter website name" autocomplete="off" autocapitalize="off" spellcheck="false" onfocus="this.select()">' +
          '<button type="button" class="sf-reload" id="sf-reload" aria-label="Reload" onclick="safariReload()">' + sym('reload', 13) + '</button>' +
        '</form>' +
        '<div class="sf-acts" data-nodrag>' +
          '<button class="tb-btn" aria-label="Share" title="Copy link" onclick="safariShare()">' + sym('share', 15) + '</button>' +
          '<button class="tb-btn" aria-label="New Tab" title="New Tab" onclick="safariNewTab()">' + sym('plus', 15) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="sf-tabs" id="sf-tabs"></div>' +
      '<div class="sf-progress" id="sf-progress"></div>' +
    '</div>' +
    '<div class="sf-view" id="sf-view"></div>';
}

function initSafari(el, opts) {
  sf = { tabs: [], cur: null, next: 1 };
  safariNewTab('', true);
  safariOpen(opts || {});
}

function safariOpen(o) {
  if (!o) return;
  if (o.newTab && !o.url) { safariNewTab(); return; }
  if (o.url) {
    var cur = safariCur();
    if (cur && !cur.hist[cur.hi]) safariGo(o.url);        // reuse an empty start-page tab
    else { safariNewTab('', true); safariGo(o.url); }
  }
}

function safariCur() { return sf.tabs.find(function (t) { return t.id === sf.cur; }); }

function safariNewTab(url, silent) {
  if (sf.tabs.length >= 8) { showToast('Close a tab to open another'); return; }
  var t = { id: sf.next++, hist: [url || ''], hi: 0, title: 'Start Page' };
  sf.tabs.push(t);
  sf.cur = t.id;
  safariRender();
  if (!silent) { var i = document.getElementById('sf-input'); if (i) i.focus(); }
}

function safariCloseTab(id, e) {
  if (e) e.stopPropagation();
  var i = sf.tabs.findIndex(function (t) { return t.id === id; });
  if (i < 0) return;
  if (sf.tabs.length === 1) { closeWindow('safari'); return; }
  sf.tabs.splice(i, 1);
  if (sf.cur === id) sf.cur = sf.tabs[Math.max(0, i - 1)].id;
  safariRender();
}

function safariSelectTab(id) { sf.cur = id; safariRender(); }

/* ---------- URL resolution ---------- */
function safariResolve(raw) {
  var s = (raw || '').trim();
  if (!s) return { kind: 'start' };
  var key = siteKeyFor(s);
  var lower = key.toLowerCase();
  var hit = Object.keys(SITES).find(function (k) { return k.toLowerCase() === lower; });
  if (hit) {
    var site = SITES[hit];
    return site.src ? { kind: 'frame', key: hit, src: site.src, title: site.title } : { kind: 'external', key: hit, site: site };
  }
  var own = /^jothibasuofficial\.github\.io(\/.*)?$/i.exec(key);
  if (own) {
    var path = (own[1] || '').replace(/^\//, '');
    return { kind: 'frame', key: key, src: ROOT + path, title: key };
  }
  var looksLikeUrl = /^(https?:\/\/)/i.test(s) || /^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(s);
  if (looksLikeUrl) {
    var full = /^https?:\/\//i.test(s) ? s : 'https://' + s;
    return { kind: 'external', key: key, site: { title: key.split('/')[0], ext: full, desc: 'This site can’t be displayed inside the portfolio window.' } };
  }
  return { kind: 'search', key: s, q: s };
}

function safariSubmit(e) {
  e.preventDefault();
  var i = document.getElementById('sf-input');
  safariGo(i ? i.value : '');
  if (i) i.blur();
}

function safariGo(raw) {
  var t = safariCur();
  if (!t) return;
  t.hist = t.hist.slice(0, t.hi + 1);
  t.hist.push(raw || '');
  t.hi = t.hist.length - 1;
  safariRender();
}
function safariBack() { var t = safariCur(); if (t && t.hi > 0) { t.hi--; safariRender(); } }
function safariForward() { var t = safariCur(); if (t && t.hi < t.hist.length - 1) { t.hi++; safariRender(); } }
function safariReload() { var t = safariCur(); if (t) safariRender(true); }

function safariShare() {
  var t = safariCur(); if (!t) return;
  var r = safariResolve(t.hist[t.hi]);
  var link = r.kind === 'external' ? r.site.ext : r.kind === 'frame' ? 'https://' + r.key : window.location.href;
  copyText(link, 'Link copied');
}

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

function safariStart() {
  var fav = [
    { n: 'Smart Audit', k: 'smartaudit.co', c: '#0A84FF', t: 'S' },
    { n: 'Compliance Box', k: 'compliancebox.co', c: '#0E179E', t: 'CB' },
    { n: 'Glukoin', k: 'glukoin.com', c: '#FF375F', t: 'G' },
    { n: 'Strakin', k: 'strakin.com', c: '#BF5AF2', t: 'S' },
    { n: 'Portfolio', k: 'jothibasuofficial.github.io', c: '#30B94D', t: '🏠' },
    { n: 'Playgrounds', k: 'jothibasuofficial.github.io/experiments', c: '#FF9F0A', t: '🧪' },
    { n: 'GitHub', k: 'github.com/jothibasuofficial', c: '#2b2b30', t: 'GH' },
    { n: 'GitHub (SA)', k: 'github.com/jothibasu-smartaudit', c: '#0A84FF', t: 'GH' },
    { n: 'LinkedIn', k: 'linkedin.com/in/jothibasuofficial', c: '#0A66C2', t: 'in' },
    { n: 'Medium', k: 'medium.com/@jothibasuofficial', c: '#111', t: 'M' }
  ];
  return '<div class="sf-start"><h1>Start Page</h1>' +
    '<h2>Favorites</h2><div class="sf-fav">' + fav.map(function (f) {
      return '<button onclick="safariGo(\'' + f.k + '\')"><span style="background:' + f.c + '">' + f.t + '</span><i>' + f.n + '</i></button>';
    }).join('') + '</div>' +
    '<h2>Reading List</h2><div class="sf-read">' + ARTICLES.map(function (a) {
      return '<a href="' + a.url + '" target="_blank" rel="noopener"><span class="sf-read-img"><img src="' + a.cover + '" alt="" loading="lazy"></span><b>' + esc(a.title) + '</b><i>' + esc(a.source) + '</i></a>';
    }).join('') + '</div>' +
    '<h2>Playgrounds</h2><div class="sf-labs">' + LABS.map(function (l) {
      return '<button onclick="safariGo(\'jothibasuofficial.github.io/' + l.path.replace('/index.html', '') + '\')"><span class="sf-folder">' + labFolder(l) + '</span><div><b>' + esc(l.name) + '</b><i>' + esc(l.topic) + '</i></div></button>';
    }).join('') + '</div></div>';
}

function safariExternal(r) {
  var s = r.site;
  return '<div class="sf-ext">' +
    (s.img ? '<div class="sf-ext-shot"><div class="shot-bar"><i></i><i></i><i></i></div><img loading="lazy" decoding="async" src="' + s.img + '" alt="' + esc(s.title) + ' preview"></div>' : '<div class="sf-ext-ico">' + sym('globe', 44) + '</div>') +
    '<h2>' + esc(s.title) + '</h2><div class="sf-ext-url">' + esc(r.key) + '</div><p>' + esc(s.desc || '') + '</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + s.ext + '" target="_blank" rel="noopener">Open in New Tab ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="safariBack()">Go Back</button></div>' +
    '<small>This website doesn’t allow being embedded, so it opens in your browser instead.</small></div>';
}

function safariSearch(r) {
  var url = 'https://duckduckgo.com/?q=' + encodeURIComponent(r.q);
  return '<div class="sf-ext"><div class="sf-ext-ico">' + sym('search', 44) + '</div><h2>Search for “' + esc(r.q) + '”</h2><p>Search the web, or look it up in the portfolio with Spotlight.</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + url + '" target="_blank" rel="noopener">Search the Web ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="openSpotlight();document.getElementById(\'spotlight-input\').value=\'' + esc(r.q).replace(/'/g, '') + '\';spotlightSearch(\'' + esc(r.q).replace(/'/g, '') + '\')">Search Portfolio</button></div></div>';
}
