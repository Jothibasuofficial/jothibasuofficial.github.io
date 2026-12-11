/* Coloured macOS-style folder icons with an embossed glyph (replaces emoji tiles for playgrounds and links).
 * folderIcon(c1, c2, glyphKey) -> inline SVG string. glyphKey: key of FOLDER_GLYPHS, or 'text:X' for a bold letter. */
var FOLDER_GLYPHS = {
  gears: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.6"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  database: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.4 3.2 3.4 14.8 0 18M12 3c-3.4 3.2-3.4 14.8 0 18"/>',
  cycle: '<path d="M20 11a8 8 0 00-14-4.5L4 9M4 4v5h5"/><path d="M4 13a8 8 0 0014 4.5L20 15M20 20v-5h-5"/>',
  network: '<circle cx="12" cy="5" r="2.3"/><circle cx="5" cy="18" r="2.3"/><circle cx="19" cy="18" r="2.3"/><path d="M12 7.3v4.2M12 11.5L6.4 16M12 11.5l5.6 4.5"/>',
  gauge: '<path d="M3.5 17.5a8.5 8.5 0 1117 0"/><path d="M12 17.5l4.2-6"/><circle cx="12" cy="17.5" r="1.3"/>',
  grid: '<path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17"/>',
  sparkles: '<path d="M11 3.5l1.9 5.4 5.4 1.9-5.4 1.9L11 18.1l-1.9-5.4L3.7 10.8l5.4-1.9z"/><path d="M18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'
};
var LAB_GLYPH = { 'js-visualizer': 'gears', 'mongo-architect': 'database', 'stack-vs-heap': 'cube', 'earth-axis': 'globe', 'mern-lifecycle': 'cycle', 'osi-model': 'network', 'devops-tycoon': 'gauge', 'kinetic-xox': 'grid', 'attention-sandbox': 'sparkles' };
var _fiN = 0;

function folderIcon(c1, c2, glyph) {
  var id = 'fi' + (++_fiN);
  var g = FOLDER_GLYPHS[glyph];
  var mark = g
    ? '<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">' + g + '</g>'
    : '<text x="12" y="17.2" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor" stroke="none" font-family="-apple-system,system-ui,sans-serif">' + String(glyph || '').replace('text:', '').replace(/[<&]/g, '') + '</text>';
  var back = 'M10 20a8 8 0 018-8h25.5c2.4 0 4.6 1 6.2 2.7L57 22h53a8 8 0 018 8v58a8 8 0 01-8 8H18a8 8 0 01-8-8z';
  var front = 'M10 40a8 8 0 018-8h92a8 8 0 018 8v48a8 8 0 01-8 8H18a8 8 0 01-8-8z';
  return '<svg class="fi" viewBox="0 0 128 108" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c2 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
    '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="' + back + '" fill="url(#' + id + 'b)"/><path d="' + back + '" fill="#000" opacity=".28"/>' +
    '<rect x="18" y="26" width="92" height="14" rx="3" fill="#fff" opacity=".85"/><rect x="14" y="30" width="100" height="14" rx="3" fill="#fff" opacity=".95"/>' +
    '<path d="' + front + '" fill="url(#' + id + 'f)"/><path d="' + front + '" fill="url(#' + id + 's)"/>' +
    '<path d="M18.5 32.6h91" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>' +
    '<g transform="translate(43.6 52.4) scale(1.7)" style="color:#000;opacity:.22;stroke:#000">' + mark + '</g>' +
    '<g transform="translate(43.6 51.2) scale(1.7)" style="color:#fff;stroke:#fff;opacity:.95">' + mark + '</g>' +
    '</svg>';
}
function labFolder(l) { return folderIcon(l.c1, l.c2, LAB_GLYPH[l.id] || 'link'); }
