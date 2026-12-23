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
