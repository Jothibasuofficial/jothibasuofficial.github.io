/* Spotlight: everything it can find. */
function spotlightIndex() {
  var idx = [];
  Object.keys(APPS).forEach(function (id) {
    if (id === 'textedit') return;
    var a = APPS[id];
    idx.push({ group: 'Applications', name: a.name, desc: 'Application', img: 'assets/images/macOS/' + a.icon, keys: a.name, run: function () { openOrFocusWindow(id); } });
  });
  PROJECTS.forEach(function (p) {
    idx.push({ group: 'Projects', name: p.name, desc: p.category + ' · ' + p.kind, img: p.thumb, keys: [p.name, p.category, p.kind, p.role, p.domain, p.tech.join(' '), p.keywords.join(' ')].join(' '), run: function () { openOrFocusWindow('finder', { project: p.id }); } });
  });
  LABS.forEach(function (l) {
    idx.push({ group: 'Playgrounds', name: l.name, desc: l.topic + ' · Interactive playground', glyph: l.glyph, gid: l.id, c1: l.c1, c2: l.c2, keys: [l.name, l.topic, l.desc].join(' '), run: function () { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace('/index.html', '') }); } });
  });
  ARTICLES.forEach(function (a) {
    idx.push({ group: 'Writing', name: a.title, desc: a.topic + ' · ' + a.source, img: a.cover, keys: [a.title, a.topic, a.desc].join(' '), run: function () { openOrFocusWindow('books', { article: a.id }); } });
  });
  TESTIMONIALS.forEach(function (t, i) {
    idx.push({ group: 'Messages', name: t.name, desc: t.role + ', ' + t.org, img: t.logo, keys: [t.name, t.org, t.role].join(' '), run: function () { openOrFocusWindow('messages', { chat: i }); } });
  });
  EXPERIENCE.forEach(function (x) {
    idx.push({ group: 'Notes', name: x.role + ' — ' + x.company, desc: x.period, img: x.logo, keys: [x.role, x.company].join(' '), run: function () { openOrFocusWindow('notes', { note: 'experience' }); } });
  });
  SKILLS.development.concat(SKILLS.design).forEach(function (s) {
    idx.push({ group: 'Skills', name: s[0], desc: 'Tools & technologies', img: skillIcon(s[1]), keys: s[0], run: function () { openOrFocusWindow('notes', { note: 'skills' }); } });
  });
  idx.push(
    { group: 'Actions', name: 'Switch to Dark Mode', desc: 'Appearance', sym: '🌙', keys: 'dark mode appearance theme night', run: function () { setThemePref('dark'); } },
    { group: 'Actions', name: 'Switch to Light Mode', desc: 'Appearance', sym: '☀️', keys: 'light mode appearance theme day', run: function () { setThemePref('light'); } },
    { group: 'Actions', name: 'Change Wallpaper', desc: 'System Settings', sym: '🖼️', keys: 'wallpaper background desktop', run: function () { handleAction('change-wallpaper'); } },
    { group: 'Actions', name: 'Download Resume', desc: 'PDF · Jothibasu_New.pdf', sym: '📄', keys: 'resume cv download pdf', run: function () { window.open(PERSON.resume, '_blank'); } },
    { group: 'Actions', name: 'Send an Email', desc: PERSON.email, sym: '✉️', keys: 'email contact hire mail message reach', run: function () { openOrFocusWindow('mail'); } },
    { group: 'Actions', name: 'Lock Screen', desc: 'System', sym: '🔒', keys: 'lock screen sleep', run: function () { openLockScreen(); } },
    { group: 'Actions', name: 'Switch to Classic View', desc: 'jothibasuofficial.github.io', sym: '🏠', keys: 'portfolio home main website', run: function () { goClassic(); } },
    { group: 'Actions', name: 'GitHub', desc: 'github.com/jothibasuofficial', sym: '🐙', keys: 'github code source', run: function () { window.open(PERSON.links.github, '_blank'); } },
    { group: 'Actions', name: 'GitHub (Smart Audit)', desc: 'github.com/jothibasu-smartaudit', sym: '🐙', keys: 'github work smart audit code source', run: function () { window.open(PERSON.links.githubWork, '_blank'); } },
    { group: 'Actions', name: 'LinkedIn', desc: 'linkedin.com/in/jothibasuofficial', sym: '💼', keys: 'linkedin network profile', run: function () { window.open(PERSON.links.linkedin, '_blank'); } }
  );
  return idx;
}
