// ===== SHARED UI HELPERS: SF-style symbols =====
var SYM_PATHS = {
  map:     '<path d="M8 14.5s4.6-4.2 4.6-8A4.6 4.6 0 003.4 6.5c0 3.8 4.6 8 4.6 8z" stroke-width="1.4"/><circle cx="8" cy="6.5" r="1.6" stroke-width="1.3"/>',
  chevL:   '<path d="M10 3.5L5.5 8l4.5 4.5" stroke-width="1.7"/>',
  chevR:   '<path d="M6 3.5L10.5 8 6 12.5" stroke-width="1.7"/>',
  chevDown:'<path d="M3.5 6l4.5 4.5L12.5 6" stroke-width="1.6"/>',
  search:  '<circle cx="6.8" cy="6.8" r="4.6" stroke-width="1.5"/><path d="M10.3 10.3l3.9 3.9" stroke-width="1.5"/>',
  grid:    '<rect x="2" y="2" width="5" height="5" rx="1.2" stroke-width="1.3"/><rect x="9" y="2" width="5" height="5" rx="1.2" stroke-width="1.3"/><rect x="2" y="9" width="5" height="5" rx="1.2" stroke-width="1.3"/><rect x="9" y="9" width="5" height="5" rx="1.2" stroke-width="1.3"/>',
  list:    '<path d="M5.5 4h8.5M5.5 8h8.5M5.5 12h8.5" stroke-width="1.5"/><circle cx="2.6" cy="4" r=".6" fill="currentColor"/><circle cx="2.6" cy="8" r=".6" fill="currentColor"/><circle cx="2.6" cy="12" r=".6" fill="currentColor"/>',
  gallery: '<rect x="1.8" y="2.5" width="12.4" height="7" rx="1.4" stroke-width="1.3"/><rect x="2.6" y="11.6" width="2.6" height="2" rx=".5" stroke-width="1.1"/><rect x="6.7" y="11.6" width="2.6" height="2" rx=".5" stroke-width="1.1"/><rect x="10.8" y="11.6" width="2.6" height="2" rx=".5" stroke-width="1.1"/>',
  share:   '<path d="M8 1.8v8.2M5.2 4.4L8 1.7l2.8 2.7" stroke-width="1.5"/><path d="M4.2 7H3.6A1.1 1.1 0 002.5 8.1v5a1.1 1.1 0 001.1 1.1h8.8a1.1 1.1 0 001.1-1.1v-5A1.1 1.1 0 0012.4 7h-.6" stroke-width="1.4"/>',
  plus:    '<path d="M8 2.5v11M2.5 8h11" stroke-width="1.6"/>',
  xmark:   '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke-width="1.6"/>',
  reload:  '<path d="M13.2 8A5.2 5.2 0 113.9 4.6" stroke-width="1.5"/><path d="M3.6 1.8v3.2h3.2" stroke-width="1.5"/>',
  lock:    '<rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor" stroke="none"/><path d="M5.2 7V5.2a2.8 2.8 0 015.6 0V7" stroke-width="1.5"/>',
  sidebar: '<rect x="1.8" y="2.8" width="12.4" height="10.4" rx="2" stroke-width="1.3"/><path d="M6 3v10" stroke-width="1.3"/>',
  folder:  '<path d="M1.8 4.6A1.6 1.6 0 013.4 3h2.7l1.4 1.6h5.1a1.6 1.6 0 011.6 1.6v5.2a1.6 1.6 0 01-1.6 1.6H3.4a1.6 1.6 0 01-1.6-1.6V4.6z" stroke-width="1.3"/>',
  doc:     '<path d="M4 1.8h5l3.2 3.2v8A1.2 1.2 0 0111 14.2H4A1.2 1.2 0 012.8 13V3A1.2 1.2 0 014 1.8z" stroke-width="1.3"/><path d="M9 1.8V5h3.2" stroke-width="1.3"/>',
  apps:    '<path d="M3 2.6h3.4v3.4H3zM9.6 2.6H13v3.4H9.6zM3 9.4h3.4v3.4H3zM9.6 9.4H13v3.4H9.6z" stroke-width="1.3"/>',
  globe:   '<circle cx="8" cy="8" r="6.2" stroke-width="1.3"/><ellipse cx="8" cy="8" rx="2.7" ry="6.2" stroke-width="1.2"/><path d="M1.9 8h12.2" stroke-width="1.2"/>',
  send:    '<path d="M14 2L2.2 6.7l4.1 1.6 1.6 4.1L14 2z" stroke-width="1.4"/><path d="M6.3 8.3L14 2" stroke-width="1.3"/>',
  compose: '<path d="M8.5 2.5H4A1.6 1.6 0 002.4 4.1v7.8A1.6 1.6 0 004 13.5h7.8a1.6 1.6 0 001.6-1.6V7.5" stroke-width="1.3"/><path d="M12.6 1.9a1.3 1.3 0 011.9 1.9L8.4 9.9l-2.6.7.7-2.6 6.1-6.1z" stroke-width="1.3"/>',
  clock:   '<circle cx="8" cy="8" r="6.2" stroke-width="1.3"/><path d="M8 4.4V8l2.4 1.6" stroke-width="1.3"/>',
  star:    '<path d="M8 1.9l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.1 4.4 13l.7-4L2.2 6.2l4-.6L8 1.9z" stroke-width="1.2"/>',
  link:    '<path d="M6.8 9.2a2.7 2.7 0 003.8 0l2.2-2.2a2.7 2.7 0 00-3.8-3.8l-.8.8" stroke-width="1.4"/><path d="M9.2 6.8a2.7 2.7 0 00-3.8 0L3.2 9a2.7 2.7 0 003.8 3.8l.8-.8" stroke-width="1.4"/>',
  person:  '<circle cx="8" cy="5.4" r="2.8" stroke-width="1.3"/><path d="M2.8 14c.6-2.7 2.6-4.2 5.2-4.2s4.6 1.5 5.2 4.2" stroke-width="1.3"/>',
  book:    '<path d="M2 3.2c1.9-.7 4-.5 6 .7 2-1.2 4.1-1.4 6-.7v9c-1.9-.7-4-.5-6 .7-2-1.2-4.1-1.4-6-.7v-9z" stroke-width="1.3"/><path d="M8 3.9v9" stroke-width="1.2"/>',
  mail:    '<rect x="1.8" y="3" width="12.4" height="10" rx="2" stroke-width="1.3"/><path d="M2.4 4.2L8 8.8l5.6-4.6" stroke-width="1.3"/>',
  briefcase:'<rect x="1.8" y="4.6" width="12.4" height="8.8" rx="1.8" stroke-width="1.3"/><path d="M5.6 4.6V3.4A1.2 1.2 0 016.8 2.2h2.4a1.2 1.2 0 011.2 1.2v1.2M1.8 8.4h12.4" stroke-width="1.3"/>',
  cap:     '<path d="M8 3L1.6 6.2 8 9.4l6.4-3.2L8 3z" stroke-width="1.3"/><path d="M4 7.9v3c0 .9 1.8 1.8 4 1.8s4-.9 4-1.8v-3" stroke-width="1.3"/>',
  wrench:  '<path d="M9.4 2.4a3.6 3.6 0 00-3.2 4.9L2.4 11.1a1.4 1.4 0 002 2l3.8-3.8a3.6 3.6 0 004.9-3.2l-2.2 2.2-1.9-.5-.5-1.9 2.2-2.2c-.4-.2-.8-.3-1.3-.3z" stroke-width="1.2"/>',
  paint:   '<path d="M8 1.8a6.2 6.2 0 100 12.4c1 0 1.4-.7 1.2-1.4-.3-1 .3-1.8 1.3-1.8h1.4a2.4 2.4 0 002.2-2.5C14 5.2 11.4 1.8 8 1.8z" stroke-width="1.3"/><circle cx="5" cy="7" r=".9" fill="currentColor" stroke="none"/><circle cx="7.8" cy="4.8" r=".9" fill="currentColor" stroke="none"/><circle cx="10.8" cy="6" r=".9" fill="currentColor" stroke="none"/>',
  pin:     '<path d="M8 14.2s4.4-3.9 4.4-7.4a4.4 4.4 0 10-8.8 0C3.6 10.3 8 14.2 8 14.2z" stroke-width="1.3"/><circle cx="8" cy="6.8" r="1.5" stroke-width="1.2"/>',
  download:'<path d="M8 2v8.2M4.8 7.2L8 10.4l3.2-3.2" stroke-width="1.5"/><path d="M2.6 12.2v.4a1.2 1.2 0 001.2 1.2h8.4a1.2 1.2 0 001.2-1.2v-.4" stroke-width="1.4"/>',
  arrowUpRight:'<path d="M5 11l6-6M5.8 5H11v5.2" stroke-width="1.5"/>',
  info:    '<circle cx="8" cy="8" r="6.2" stroke-width="1.3"/><path d="M8 7.2v4M8 4.9v.1" stroke-width="1.6"/>',
  display: '<rect x="1.8" y="2.4" width="12.4" height="8.4" rx="1.6" stroke-width="1.3"/><path d="M5.6 13.6h4.8M8 10.8v2.8" stroke-width="1.3"/>',
  sun:     '<circle cx="8" cy="8" r="2.8" stroke-width="1.3"/><path d="M8 1.4v1.6M8 13v1.6M1.4 8H3M13 8h1.6M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M3.3 12.7l1.1-1.1M11.6 4.4l1.1-1.1" stroke-width="1.3"/>',
  dock:    '<rect x="1.8" y="2.4" width="12.4" height="11.2" rx="2" stroke-width="1.3"/><path d="M4.4 11.2h7.2" stroke-width="1.6"/>',
  check:   '<path d="M3.2 8.4l3 3 6.6-7" stroke-width="1.8"/>'
};

function sym(name, size, extra) {
  var p = SYM_PATHS[name] || '';
  var s = size || 16;
  return '<svg class="sym sym-' + name + (extra ? ' ' + extra : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
}

function appIconSrc(id) { return 'assets/images/macOS/' + APPS[id].icon; }

function el(html) {
  var t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
}

// Tech name → chip with its logo (paths come from techLogo in ../../assets/js/projects/lookup.js)
function techChip(t) {
  var src = typeof techLogo === 'function' ? techLogo(t) : '';
  var icon = src ? '<img loading="lazy" decoding="async"' + (TECH_META[t].ink ? ' class="ink"' : '') + ' src="' + ROOT + src + '" alt="" width="14" height="14">' : '<i class="mono">' + esc(t.charAt(0)) + '</i>';
  return '<span class="chip">' + icon + esc(t) + '</span>';
}

function siteKeyFor(url) {
  return String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/^www\./, '').replace(/#.*$/, '');
}
