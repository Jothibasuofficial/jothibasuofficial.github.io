/* Safari: tabs and addresses. */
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
