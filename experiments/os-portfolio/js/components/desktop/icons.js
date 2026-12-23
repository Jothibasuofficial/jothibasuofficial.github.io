/* Desktop icons, widgets and the context menu. */
function folderSVG(c1, c2) {
  var id = 'f' + Math.random().toString(36).slice(2, 7);
  return '<svg viewBox="0 0 64 52" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="M3 7a5 5 0 015-5h13.2a5 5 0 013.8 1.8L28 7h28a5 5 0 015 5v32a5 5 0 01-5 5H8a5 5 0 01-5-5V7z" fill="' + c2 + '" opacity=".9"/>' +
    '<rect x="2" y="12" width="60" height="38" rx="5" fill="url(#' + id + 'a)"/><rect x="2" y="12" width="60" height="14" rx="5" fill="url(#' + id + 'b)"/></svg>';
}
function pdfSVG() {
  return '<svg viewBox="0 0 48 60" width="100%" height="100%" aria-hidden="true"><path d="M6 4a4 4 0 014-4h20l14 14v42a4 4 0 01-4 4H10a4 4 0 01-4-4V4z" fill="#fff"/><path d="M30 0l14 14H34a4 4 0 01-4-4V0z" fill="#d8dce6"/><rect x="6" y="36" width="38" height="14" rx="3" fill="#FF453A"/><text x="25" y="46.6" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-weight="700" font-size="9" fill="#fff">PDF</text></svg>';
}

var DESKTOP_ICONS = [
  { id: 'di-projects', label: 'Projects', art: function () { return folderSVG('#8AD2FF', '#3C9CF5'); }, run: "openOrFocusWindow('finder',{loc:'projects'})" },
  { id: 'di-labs', label: 'Playgrounds', art: function () { return folderSVG('#C9A6FF', '#8B5CF6'); }, run: "openOrFocusWindow('finder',{loc:'playgrounds'})" },
  { id: 'di-resume', label: 'Resume.pdf', art: pdfSVG, run: "handleAction('resume')", pdf: true }
];

function renderDesktopIcons() {
  var host = document.getElementById('desktop-icons');
  if (!host) return;
  host.innerHTML = DESKTOP_ICONS.map(function (d) {
    return '<div class="di-item" id="' + d.id + '" tabindex="0" role="button" aria-label="' + d.label + '" onclick="selectDesktopIcon(this);if(window.matchMedia(\'(pointer: coarse)\').matches){' + d.run + '}" ondblclick="' + d.run + '" onkeydown="if(event.key===\'Enter\'){' + d.run + '}">' +
      '<div class="di-icon' + (d.pdf ? ' pdf' : '') + '">' + d.art() + '</div><div class="di-label">' + d.label + '</div></div>';
  }).join('');
}

function selectDesktopIcon(el) {
  document.querySelectorAll('.di-item').forEach(function (d) { d.classList.remove('selected'); });
  el.classList.add('selected');
}
function deselectAllDesktopIcons() { document.querySelectorAll('.di-item.selected').forEach(function (d) { d.classList.remove('selected'); }); }

/* ---------- Widgets ---------- */
function renderWidgets() {
  var host = document.getElementById('widgets');
  if (!host) return;
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
  var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  var monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m];
  var cells = '';
  ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(function (d) { cells += '<i class="dow">' + d + '</i>'; });
  for (var b = 0; b < first; b++) cells += '<i></i>';
  for (var d = 1; d <= days; d++) cells += '<i class="' + (d === today ? 'today' : '') + '">' + d + '</i>';
  var cur = EXPERIENCE[0];
  host.innerHTML =
    '<div class="widget w-cal"><div class="w-cal-h"><b>' + monthName.toUpperCase() + '</b><span>' + y + '</span></div><div class="w-cal-g">' + cells + '</div></div>' +
    '<button class="widget w-me" onclick="openOrFocusWindow(\'notes\',{note:\'about\'})"><img src="' + PERSON.avatar + '" alt=""><span class="w-me-t"><i class="live"></i><em>Currently</em><b>' + PERSON.name + '</b><small>' + 'CTSO' + ' · ' + cur.company + '</small></span></button>';
}

/* ---------- Context menu ---------- */
function showContextMenu(e) {
  e.preventDefault();
  closeAllMenus();
  var cm = document.getElementById('context-menu');
  if (!cm) return;
  cm.classList.add('open');
  var w = cm.offsetWidth || 230, h = cm.offsetHeight || 220;
  cm.style.left = Math.max(6, Math.min(e.clientX, window.innerWidth - w - 6)) + 'px';
  cm.style.top = Math.max(32, Math.min(e.clientY, window.innerHeight - h - 6)) + 'px';
}
function contextMenuClose() { var cm = document.getElementById('context-menu'); if (cm) cm.classList.remove('open'); }
