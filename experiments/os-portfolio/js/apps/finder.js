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

/* ---------- Data per location ---------- */
function finderBuild(loc) {
  if (loc === 'applications') {
    return Object.keys(APPS).filter(function (id) { return id !== 'textedit'; }).map(function (id) {
      return { id: id, name: APPS[id].name, sub: 'Application', kind: 'Application', img: appIconSrc(id), type: 'app', go: function () { openOrFocusWindow(id); } };
    });
  }
  if (loc === 'projects') {
    return PROJECTS.map(function (p) {
      return { id: p.id, name: p.name, sub: p.category, kind: p.kind, role: p.role, thumb: p.thumb, color: p.color, type: 'project', mobile: p.mobile, go: function () { openQuickLook(p.id); } };
    });
  }
  if (loc === 'playgrounds') {
    return LABS.map(function (l) {
      return { id: l.id, name: l.name, sub: l.topic, kind: 'Playground', desc: l.desc, glyph: l.glyph, c1: l.c1, c2: l.c2, type: 'lab', go: function () { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace('/index.html', '') }); } };
    });
  }
  if (loc === 'documents') {
    return [
      { id: 'resume', name: 'Jothibasu_Resume.pdf', sub: 'PDF Document', kind: 'PDF', type: 'pdf', go: function () { window.open(PERSON.resume, '_blank'); } },
      { id: 'n-about', name: 'About Me', sub: 'Note', kind: 'Note', img: appIconSrc('notes'), type: 'app', go: function () { openOrFocusWindow('notes', { note: 'about' }); } },
      { id: 'n-exp', name: 'Experience', sub: 'Note', kind: 'Note', img: appIconSrc('notes'), type: 'app', go: function () { openOrFocusWindow('notes', { note: 'experience' }); } },
      { id: 'n-edu', name: 'Education', sub: 'Note', kind: 'Note', img: appIconSrc('notes'), type: 'app', go: function () { openOrFocusWindow('notes', { note: 'education' }); } }
    ];
  }
  if (loc === 'network') {
    var L = PERSON.links;
    var link = function (id, name, sub, url, c) { return { id: id, name: name, sub: sub, kind: 'Link', glyph: name.charAt(0), c1: c[0], c2: c[1], type: 'lab', go: function () { window.open(url, '_blank'); } }; };
    return [
      link('gh', 'GitHub', 'github.com/jothibasuofficial', L.github, ['#4a4a52', '#1c1c20']),
      link('gw', 'GitHub · Smart Audit', 'github.com/jothibasu-smartaudit', L.githubWork, ['#0A84FF', '#0a3f8c']),
      link('in', 'LinkedIn', 'linkedin.com/in/jothibasuofficial', L.linkedin, ['#2d8cff', '#0a66c2']),
      link('md', 'Medium', 'medium.com/@jothibasuofficial', L.medium, ['#555', '#111']),
      link('tw', 'X / Twitter', '@ImJothiBasu', L.twitter, ['#444', '#000']),
      link('fb', 'Facebook', 'Jothibasu.officialpage', L.facebook, ['#4c8dff', '#1877f2']),
      { id: 'site', name: 'Classic Portfolio', sub: 'jothibasuofficial.github.io', kind: 'Link', img: 'assets/images/macOS/portfolio.svg', type: 'app', go: function () { goClassic(); } }
    ];
  }
  return [];
}

function finderSearchAll(q) {
  var out = [];
  ['applications', 'projects', 'playgrounds', 'documents', 'network'].forEach(function (l) {
    finderBuild(l).forEach(function (it) {
      var hay = (it.name + ' ' + it.sub + ' ' + (it.kind || '') + ' ' + (it.role || '')).toLowerCase();
      if (hay.indexOf(q) > -1) out.push(it);
    });
  });
  return out;
}

/* ---------- Navigation ---------- */
function finderNavigate(loc, replace) {
  finderState.loc = loc;
  finderState.query = '';
  var s = document.getElementById('fd-search'); if (s) s.value = '';
  if (!replace) { finderState.history = finderState.history.slice(0, finderState.hIdx + 1); finderState.history.push(loc); finderState.hIdx++; }
  else { finderState.history = [loc]; finderState.hIdx = 0; }
  finderState.tag = null;
  finderRender();
}
function finderGo(loc) { if (!FINDER_LOCS[loc]) return; if (loc === finderState.loc && !finderState.query && !finderState.tag) return; finderNavigate(loc); }
function finderBack() { if (finderState.hIdx > 0) { finderState.hIdx--; finderState.loc = finderState.history[finderState.hIdx]; finderState.query = ''; finderState.tag = null; var s = document.getElementById('fd-search'); if (s) s.value = ''; finderRender(); } }
function finderForward() { if (finderState.hIdx < finderState.history.length - 1) { finderState.hIdx++; finderState.loc = finderState.history[finderState.hIdx]; finderState.query = ''; finderState.tag = null; finderRender(); } }
function finderView(v) { finderState.view = v; finderRender(); }
function finderSearch(q) { finderState.query = (q || '').toLowerCase().trim(); finderState.selected = -1; finderRender(); }
function finderTag(tag) { finderState.loc = 'projects'; finderState.tag = tag; finderState.query = ''; finderState.selected = -1; finderRender(); }

/* ---------- Render ---------- */
function finderRender() {
  var content = document.getElementById('fd-content');
  if (!content) return;
  var st = finderState;
  var loc = FINDER_LOCS[st.loc];
  var items;
  var title = loc.title, crumbs = loc.crumbs;
  if (st.query) { items = finderSearchAll(st.query); title = 'Search: “' + st.query + '”'; crumbs = ['This Mac', 'Search']; }
  else {
    items = finderBuild(st.loc);
    if (st.tag) { items = items.filter(function (i) { return i.kind === st.tag; }); title = 'Tag: ' + st.tag; crumbs = ['Tags', st.tag]; }
  }
  st.items = items;
  if (st.selected >= items.length) st.selected = -1;
  if (st.view === 'gallery' && st.selected < 0 && items.length) st.selected = 0;

  document.getElementById('fd-title').textContent = title;
  document.getElementById('fd-count').textContent = items.length + (items.length === 1 ? ' item' : ' items');
  document.querySelectorAll('#fd-side .fd-row[data-loc]').forEach(function (r) { r.classList.toggle('selected', !st.query && !st.tag && r.getAttribute('data-loc') === st.loc); });
  document.querySelectorAll('#fd-views button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === st.view); });
  var back = document.getElementById('fd-back'), fwd = document.getElementById('fd-fwd');
  if (back) back.disabled = st.hIdx <= 0;
  if (fwd) fwd.disabled = st.hIdx >= st.history.length - 1;
  document.getElementById('fd-path').innerHTML = crumbs.map(function (c, i) { return '<span class="crumb">' + (i === 0 ? sym('display', 12) : sym('folder', 12)) + esc(c) + '</span>'; }).join('<i>›</i>');

  if (!items.length) { content.className = 'fd-content'; content.innerHTML = '<div class="fd-empty">' + sym('search', 28) + '<div>No results</div></div>'; finderStatus(); return; }

  if (st.view === 'icons') { content.className = 'fd-content v-icons'; content.innerHTML = items.map(finderTile).join(''); }
  else if (st.view === 'list') { content.className = 'fd-content v-list'; content.innerHTML = finderList(items); }
  else { content.className = 'fd-content v-gallery'; content.innerHTML = finderGallery(items); }
  finderApplySelection();
  finderStatus();
}

function finderArt(it, cls) {
  if (it.thumb) return '<div class="' + cls + ' art-thumb' + (it.mobile ? ' mobile' : '') + '"><img src="' + it.thumb + '" alt="" loading="lazy" decoding="async" draggable="false"></div>';
  if (it.img) return '<div class="' + cls + ' art-app"><img src="' + it.img + '" alt="" loading="lazy" decoding="async" draggable="false"></div>';
  if (it.type === 'pdf') return '<div class="' + cls + ' art-pdf"><span>PDF</span></div>';
  return '<div class="' + cls + ' art-folder">' + folderIcon(it.c1, it.c2, it.kind === 'Link' ? 'text:' + it.glyph : (LAB_GLYPH[it.id] || 'link')) + '</div>';
}

function finderTile(it, i) {
  return '<div class="fd-tile" data-i="' + i + '" onclick="finderClick(event,' + i + ')" ondblclick="finderOpenItem(' + i + ')">' +
    finderArt(it, 'tile-art') + '<div class="tile-name"><span>' + esc(it.name) + '</span></div></div>';
}

function finderList(items) {
  return '<div class="fl-head"><span>Name</span><span>Kind</span><span>Category</span><span>Role</span></div>' +
    items.map(function (it, i) {
      return '<div class="fl-row" data-i="' + i + '" onclick="finderClick(event,' + i + ')" ondblclick="finderOpenItem(' + i + ')">' +
        '<span class="fl-name">' + finderArt(it, 'fl-art') + '<b>' + esc(it.name) + '</b></span><span>' + esc(it.kind || '') + '</span><span>' + esc(it.sub || '') + '</span><span>' + esc(it.role || '—') + '</span></div>';
    }).join('');
}

function finderGallery(items) {
  var sel = items[Math.max(0, finderState.selected)];
  var big = sel.thumb ? '<img src="' + sel.thumb + '" alt="" draggable="false">' : (sel.img ? '<img class="is-icon" src="' + sel.img + '" alt="" draggable="false">' : finderArt(sel, 'g-glyph'));
  var p = sel.type === 'project' ? PROJECTS.find(function (x) { return x.id === sel.id; }) : null;
  var meta = p ? '<div class="g-meta"><h3>' + esc(p.name) + '</h3><p>' + esc(p.desc) + '</p><div class="chips">' + p.tech.slice(0, 6).map(techChip).join('') + '</div></div>'
    : '<div class="g-meta"><h3>' + esc(sel.name) + '</h3><p>' + esc(sel.desc || sel.sub || '') + '</p></div>';
  return '<div class="fg-stage" ondblclick="finderOpenItem(' + finderState.selected + ')">' + big + '</div>' + meta +
    '<div class="fg-strip">' + items.map(function (it, i) { return '<div class="fg-thumb" data-i="' + i + '" onclick="finderClick(event,' + i + ')">' + finderArt(it, 'fg-art') + '</div>'; }).join('') + '</div>';
}

function finderStatus() {
  var s = document.getElementById('fd-status');
  if (!s) return;
  var n = finderState.items.length;
  s.textContent = finderState.selected > -1 ? '1 of ' + n + ' selected' : n + (n === 1 ? ' item' : ' items');
}

function finderApplySelection() {
  var content = document.getElementById('fd-content');
  if (!content) return;
  content.querySelectorAll('[data-i]').forEach(function (n) { n.classList.toggle('selected', parseInt(n.getAttribute('data-i'), 10) === finderState.selected); });
}

function finderSelect(i) {
  var changed = finderState.selected !== i;
  finderState.selected = i;
  if (finderState.view === 'gallery' && changed) { finderRender(); var strip = document.querySelector('.fg-thumb.selected'); if (strip && strip.scrollIntoView) strip.scrollIntoView({ inline: 'center', block: 'nearest' }); return; }
  finderApplySelection();
  finderStatus();
}

function finderClick(e, i) {
  e.stopPropagation();
  finderSelect(i);
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && finderState.view !== 'gallery') finderOpenItem(i);
}
function finderBlank(e) { if (e.target.id === 'fd-content') { finderState.selected = -1; finderApplySelection(); finderStatus(); } }
function finderOpenItem(i) { var it = finderState.items[i]; if (it && it.go) it.go(); }

function finderQuickLook() {
  var it = finderState.items[finderState.selected];
  if (!it) { showToast('Select an item to Quick Look'); return; }
  if (it.type === 'project') openQuickLook(it.id); else finderOpenItem(finderState.selected);
}

function finderKey(e) {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  var st = finderState, n = st.items.length;
  if (!n) return;
  var cols = 1;
  if (st.view === 'icons') {
    var tiles = document.querySelectorAll('#fd-content .fd-tile');
    if (tiles.length > 1) { var top = tiles[0].offsetTop; cols = 0; tiles.forEach(function (t) { if (t.offsetTop === top) cols++; }); }
  }
  var cur = st.selected, next = cur;
  if (e.key === 'ArrowRight' && st.view !== 'list') next = cur < 0 ? 0 : Math.min(n - 1, cur + 1);
  else if (e.key === 'ArrowLeft' && st.view !== 'list') next = cur < 0 ? 0 : Math.max(0, cur - 1);
  else if (e.key === 'ArrowDown') next = cur < 0 ? 0 : Math.min(n - 1, cur + (st.view === 'icons' ? cols : 1));
  else if (e.key === 'ArrowUp') next = cur < 0 ? 0 : Math.max(0, cur - (st.view === 'icons' ? cols : 1));
  else if (e.key === 'Enter') { if (cur > -1) { e.preventDefault(); finderOpenItem(cur); } return; }
  else if (e.key === ' ') { e.preventDefault(); finderQuickLook(); return; }
  else return;
  e.preventDefault();
  finderSelect(next);
  var node = document.querySelector('#fd-content [data-i="' + next + '"]');
  if (node && node.scrollIntoView) node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/* ---------- Quick Look ---------- */
var qlState = { id: null, idx: 0 };

function openQuickLook(id) {
  var p = PROJECTS.find(function (x) { return x.id === id; });
  var host = document.getElementById('quicklook');
  if (!p || !host) return;
  qlState = { id: id, idx: 0 };
  var site = p.link ? siteKeyFor(p.link) : '';
  host.innerHTML =
    '<div class="ql-backdrop" onclick="closeQuickLook()"></div>' +
    '<div class="ql-panel' + (p.mobile ? ' is-mobile' : '') + '" role="dialog" aria-label="' + esc(p.name) + ' — Quick Look">' +
      '<div class="ql-bar"><div class="tl-group"><button class="tl tl-red" aria-label="Close" onclick="closeQuickLook()"></button><span class="tl tl-off"></span><span class="tl tl-off"></span></div>' +
        '<div class="ql-title">' + esc(p.name) + '</div><div class="ql-bar-sp"></div></div>' +
      '<div class="ql-scroll">' +
        '<div class="ql-hero" style="--c:' + p.color + '">' +
          '<button class="ql-nav prev" aria-label="Previous" onclick="qlStep(-1)">' + sym('chevL', 18) + '</button>' +
          '<div class="ql-track" id="ql-track"><div class="ql-slide story" role="img" aria-label="Animated story of ' + esc(p.name) + '">' + (window.storyArt ? storyArt(p) : '') + '</div>' + p.images.map(function (src, i) { return '<div class="ql-slide"><img src="' + src + '" alt="' + esc(p.name) + ' screenshot"' + (i ? ' loading="lazy"' : '') + ' decoding="async" draggable="false"></div>'; }).join('') + '</div>' +
          '<button class="ql-nav next" aria-label="Next" onclick="qlStep(1)">' + sym('chevR', 18) + '</button>' +
          '<div class="ql-dots" id="ql-dots">' + [0].concat(p.images).map(function (_, i) { return '<i class="' + (i === 0 ? 'on' : '') + '" onclick="qlGo(' + i + ')"></i>'; }).join('') + '</div>' +
        '</div>' +
        '<div class="ql-body">' +
          '<div class="ql-main">' +
            '<div class="ql-kicker">' + esc(p.category) + '</div><h2>' + esc(p.name) + '</h2><p class="ql-desc">' + esc(p.desc) + '</p>' +
            (p.tagline ? '<div class="ql-tag">' + esc(p.tagline) + '</div>' : '') +
            '<h4>'+ sym('person', 12) + ' Ownership</h4><ul class="ql-own">' + p.responsibilities.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
            '<h4>'+ sym('check', 12) + ' Capabilities</h4><ul class="ql-feat">' + p.features.map(function (f) { return '<li>' + sym('check', 14) + '<span><b>' + esc(f[0]) + '</b><em>' + esc(f[1]) + '</em></span></li>'; }).join('') + '</ul>' +
            '<h4>'+ sym('wrench', 12) + ' Engineering highlights</h4><ul class="ql-own ql-eng">' + p.engineering.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
            '<h4>'+ sym('apps', 12) + ' Technology stack</h4>' + Object.keys(p.stack).map(function (k) { return '<div class="ql-layer"><i>' + esc(k) + '</i><div class="chips">' + p.stack[k].map(techChip).join('') + '</div></div>'; }).join('') +
            '<h4>' + sym('search', 12) + ' Keywords</h4><div class="chips ql-kw">' + p.keywords.map(function (k) { return '<button class="chip" onclick="closeQuickLook();openSpotlight(\'' + k.replace(/'/g, '') + '\')">#' + esc(k) + '</button>'; }).join('') + '</div>' +
          '</div>' +
          '<aside class="ql-info"><dl>' +
            '<dt>' + sym('person', 11) + ' Role</dt><dd>' + esc(p.role) + '</dd><dt>' + sym('briefcase', 11) + ' Domain</dt><dd>' + esc(p.domain) + '</dd><dt>' + sym('display', 11) + ' Platform</dt><dd>' + esc(p.platform) + '</dd><dt>' + sym('folder', 11) + ' Type</dt><dd>' + esc(p.kind) + '</dd>' +
          '</dl><div class="ql-actions">' +
            (p.link ? '<a class="btn btn-primary" href="' + p.link + '" target="_blank" rel="noopener">' + esc(p.linkLabel || 'Visit') + ' ' + sym('arrowUpRight', 13) + '</a>' : '') +
            (p.altLink ? '<a class="btn" href="' + p.altLink + '" target="_blank" rel="noopener">' + esc(p.altLabel) + '</a>' : '') +
            (p.demo ? '<a class="btn" href="' + p.demo + '" target="_blank" rel="noopener">Watch demo</a>' : '') +
            (p.link && SITES[site] ? '<button class="btn" onclick="closeQuickLook();openOrFocusWindow(\'safari\',{url:\'' + site + '\'})">Preview in Safari</button>' : '') +
            '<button class="btn" onclick="closeQuickLook();openOrFocusWindow(\'mail\')">Discuss this project</button>' +
          '</div></aside>' +
        '</div>' +
      '</div>' +
    '</div>';
  host.classList.add('open');
  var track = document.getElementById('ql-track');
  if (track) track.addEventListener('scroll', function () {
    var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    qlState.idx = i;
    document.querySelectorAll('#ql-dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }, { passive: true });
}

function qlGo(i) {
  var t = document.getElementById('ql-track');
  if (t) t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' });
}
function qlStep(d) {
  var p = PROJECTS.find(function (x) { return x.id === qlState.id; });
  if (!p) return;
  var n = p.images.length + 1;
  qlGo((qlState.idx + d + n) % n);
}
function closeQuickLook() {
  var host = document.getElementById('quicklook');
  if (host) { host.classList.remove('open'); host.innerHTML = ''; }
  qlState.id = null;
}
