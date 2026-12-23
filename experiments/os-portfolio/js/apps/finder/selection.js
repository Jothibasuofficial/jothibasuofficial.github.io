/* Finder: selecting and opening. */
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
