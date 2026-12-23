// ===== FINDER =====
// Sidebar locations, icon / list / gallery views, search, history, keyboard nav, Quick Look.
var finderState = { loc: 'projects', view: 'icons', query: '', selected: -1, items: [], history: [], hIdx: -1, sidebar: true };

var FINDER_LOCS = {
  applications: { title: 'Applications', sym: 'apps',   crumbs: ['Macintosh HD', 'Applications'] },
  projects:     { title: 'Projects',     sym: 'folder', crumbs: ['Macintosh HD', 'Users', 'jothibasu', 'Projects'] },
  playgrounds:  { title: 'Playgrounds',  sym: 'wrench', crumbs: ['Macintosh HD', 'Users', 'jothibasu', 'Playgrounds'] },
  documents:    { title: 'Documents',    sym: 'doc',    crumbs: ['Macintosh HD', 'Users', 'jothibasu', 'Documents'] },
  network:      { title: 'Network',      sym: 'globe',  crumbs: ['Network'] }
};

function getFinderContent() {
  var row = function (id) {
    var l = FINDER_LOCS[id];
    return '<button class="fd-row" data-loc="' + id + '" onclick="finderGo(\'' + id + '\')">' + sym(l.sym, 16) + '<span>' + l.title + '</span></button>';
  };
  return '<div class="fd-side" id="fd-side">' +
      '<div class="fd-side-pad win-drag"></div>' +
      '<div class="fd-group">Favorites</div>' + row('applications') + row('projects') + row('playgrounds') + row('documents') +
      '<div class="fd-group">Locations</div>' + row('network') +
      '<div class="fd-group">Tags</div>' +
      '<button class="fd-row" onclick="finderTag(\'SaaS\')"><i class="fd-dot" style="background:#0A84FF"></i><span>SaaS</span></button>' +
      '<button class="fd-row" onclick="finderTag(\'Mobile\')"><i class="fd-dot" style="background:#30D158"></i><span>Mobile</span></button>' +
      '<button class="fd-row" onclick="finderTag(\'Web\')"><i class="fd-dot" style="background:#BF5AF2"></i><span>Web</span></button>' +
    '</div>' +
    '<div class="fd-main" tabindex="0" id="fd-main" onkeydown="finderKey(event)">' +
      '<div class="fd-bar win-drag">' +
        '<div class="fd-nav" data-nodrag>' +
          '<button class="tb-btn" id="fd-back" aria-label="Back" onclick="finderBack()">' + sym('chevL') + '</button>' +
          '<button class="tb-btn" id="fd-fwd" aria-label="Forward" onclick="finderForward()">' + sym('chevR') + '</button>' +
        '</div>' +
        '<div class="fd-title"><div class="fd-title-main" id="fd-title">Projects</div><div class="fd-title-sub" id="fd-count"></div></div>' +
        '<div class="seg" data-nodrag id="fd-views">' +
          '<button data-view="icons" aria-label="Icons" onclick="finderView(\'icons\')">' + sym('grid', 15) + '</button>' +
          '<button data-view="list" aria-label="List" onclick="finderView(\'list\')">' + sym('list', 15) + '</button>' +
          '<button data-view="gallery" aria-label="Gallery" onclick="finderView(\'gallery\')">' + sym('gallery', 15) + '</button>' +
        '</div>' +
        '<button class="tb-btn" data-nodrag aria-label="Quick Look" title="Quick Look (Space)" onclick="finderQuickLook()">' + sym('star', 15) + '</button>' +
        '<label class="search-field" data-nodrag>' + sym('search', 13) + '<input id="fd-search" placeholder="Search" oninput="finderSearch(this.value)" autocomplete="off" spellcheck="false"></label>' +
      '</div>' +
      '<div class="fd-content" id="fd-content" onclick="finderBlank(event)"></div>' +
      '<div class="fd-foot"><div class="fd-path" id="fd-path"></div><div class="fd-status" id="fd-status"></div></div>' +
    '</div>';
}

function initFinder(el, opts) {
  finderState.history = []; finderState.hIdx = -1; finderState.query = ''; finderState.selected = -1;
  if (!finderState.sidebar) el.classList.add('no-side');
  finderNavigate(finderState.loc || 'projects', true);
  finderOpen(opts || {});
  var m = document.getElementById('fd-main');
  if (m) m.focus({ preventScroll: true });
}

function finderOpen(o) {
  if (!o) return;
  if (o.loc) finderGo(o.loc);
  if (o.view) finderView(o.view);
  if (o.toggle === 'sidebar') finderToggleSidebar();
  if (o.project) {
    finderGo('projects');
    var i = finderState.items.findIndex(function (x) { return x.id === o.project; });
    if (i > -1) { finderSelect(i); setTimeout(function () { openQuickLook(o.project); }, 260); }
  }
}

function finderToggleSidebar() {
  finderState.sidebar = !finderState.sidebar;
  var w = document.getElementById('win-finder');
  if (w) w.classList.toggle('no-side', !finderState.sidebar);
}
