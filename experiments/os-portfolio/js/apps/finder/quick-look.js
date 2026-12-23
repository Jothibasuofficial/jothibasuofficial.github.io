/* Quick Look. */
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
