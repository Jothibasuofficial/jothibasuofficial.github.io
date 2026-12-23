/* Finder: what the window lists. */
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
