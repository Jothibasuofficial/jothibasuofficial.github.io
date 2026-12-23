/* Finder: what each place holds. */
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
