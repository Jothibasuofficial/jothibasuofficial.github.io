// ===== NOTES (About me, experience, education, skills, contact) =====
var notesState = { note: 'about' };

var NOTE_LIST = [
  { id: 'about',      title: 'About Me',        snip: 'Co-Founder & CTSO',  sym: 'person' },
  { id: 'experience', title: 'Experience',      snip: 'Smart Audit · Strakin · Search Anything', sym: 'briefcase' },
  { id: 'education',  title: 'Education',       snip: 'Chennai Institute of Technology', sym: 'cap' },
  { id: 'skills',     title: 'Skills & Tools',  snip: 'Development, cloud and design', sym: 'wrench' },
  { id: 'contact',    title: 'Contact',         snip: PERSON.email, sym: 'mail' }
];

function yearsExperience() { return Math.max(10, new Date().getFullYear() - 2016); }

function getNotesContent() {
  return '<div class="nt-side">' +
      '<div class="nt-side-top win-drag"><span class="nt-folder">' + sym('folder', 14) + ' Jothibasu</span></div>' +
      '<div class="nt-pin">Pinned</div>' +
      '<div class="nt-list" id="nt-list">' + NOTE_LIST.map(function (n) {
        return '<button class="nt-item" data-note="' + n.id + '" onclick="notesGo(\'' + n.id + '\')"><span class="nt-ico">' + sym(n.sym, 15) + '</span><span class="nt-txt"><b>' + n.title + '</b><i>' + esc(n.snip) + '</i></span></button>';
      }).join('') + '</div>' +
    '</div>' +
    '<div class="nt-main">' +
      '<div class="nt-bar win-drag"><div class="nt-bar-title" id="nt-bar-title">About Me</div>' +
        '<div class="nt-bar-actions" data-nodrag>' +
          '<button class="tb-btn" aria-label="Copy email" title="Copy email" onclick="copyText(PERSON.email,\'Email copied\')">' + sym('mail', 15) + '</button>' +
          '<button class="tb-btn" aria-label="Download resume" title="Download resume" onclick="handleAction(\'resume\')">' + sym('download', 15) + '</button>' +
          '<button class="tb-btn" aria-label="Switch to classic view" title="Switch to classic view" onclick="handleAction(\'main-portfolio\')">' + sym('share', 15) + '</button>' +
        '</div></div>' +
      '<div class="nt-page" id="nt-page"></div>' +
    '</div>';
}

function initNotes(el, opts) { notesGo((opts && opts.note) || notesState.note || 'about', true); }
function notesOpen(o) { if (o && o.note) notesGo(o.note); }

function notesGo(id, instant) {
  if (!NOTE_LIST.some(function (n) { return n.id === id; })) id = 'about';
  notesState.note = id;
  document.querySelectorAll('#nt-list .nt-item').forEach(function (b) { b.classList.toggle('selected', b.getAttribute('data-note') === id); });
  var t = document.getElementById('nt-bar-title');
  var meta = NOTE_LIST.find(function (n) { return n.id === id; });
  if (t) t.textContent = meta.title;
  var page = document.getElementById('nt-page');
  if (!page) return;
  var html = id === 'experience' ? notesExperience() : id === 'education' ? notesEducation() : id === 'skills' ? notesSkills() : id === 'contact' ? notesContact() : notesAbout();
  page.innerHTML = '<div class="nt-doc ' + (instant ? '' : 'fade-in') + '">' + html + '</div>';
  page.scrollTop = 0;
}

function notesAbout() {
  var cur = EXPERIENCE[0];
  return '<div class="ab-hero">' +
      '<div class="ab-photo"><img src="' + PERSON.avatar + '" alt="' + PERSON.name + '"></div>' +
      '<div class="ab-id"><div class="ab-hi">Hi, I’m</div><h1>' + PERSON.name + '</h1><div class="ab-role">' + PERSON.role + '</div>' +
        '<div class="ab-now"><i></i>' + 'CTSO' + ' at ' + cur.company + '</div></div>' +
    '</div>' +
    '<div class="ab-stats">' +
      '<div><b>' + yearsExperience() + '+</b><span>Years building</span></div>' +
      '<div><b>' + PROJECTS.length + '</b><span>Production ecosystems</span></div>' +
      '<div><b>' + LABS.length + '</b><span>Live playgrounds</span></div>' +
      '<div><b>' + TESTIMONIALS.length + '</b><span>Endorsements</span></div>' +
    '</div>' +
    '<h2>Technology &amp; security leadership</h2>' +
    '<p>' + esc(PERSON.bio) + '</p><p>' + esc(PERSON.philosophy) + '</p>' +
    '<h3>What I focus on</h3><div class="ab-focus">' + PERSON.focus.map(function (f) { return '<div><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></div>'; }).join('') + '</div>' +
    '<div class="ab-cta"><button class="btn btn-primary" onclick="openOrFocusWindow(\'finder\',{loc:\'projects\'})">' + sym('folder', 14) + ' View projects</button>' +
      '<button class="btn" onclick="openOrFocusWindow(\'mail\')">' + sym('mail', 14) + ' Say hello</button>' +
      '<button class="btn" onclick="handleAction(\'resume\')">' + sym('download', 14) + ' Download CV</button></div>' +
    '<h3>Elsewhere</h3><div class="ab-links">' +
      [['GitHub', PERSON.links.github], ['GitHub · Smart Audit', PERSON.links.githubWork], ['LinkedIn', PERSON.links.linkedin], ['Medium', PERSON.links.medium], ['X / Twitter', PERSON.links.twitter]].map(function (l) { return '<a class="pill" href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + ' ' + sym('arrowUpRight', 11) + '</a>'; }).join('') +
    '</div>';
}

function notesExperience() {
  return '<h2>Experience</h2><p class="muted">Where I’ve built, led and shipped.</p><div class="tline">' +
    EXPERIENCE.map(function (x, i) {
      return '<article class="tline-item' + (i === 0 ? ' current' : '') + '"><div class="tline-logo"><img loading="lazy" decoding="async" src="' + x.logo + '" alt="" onerror="this.style.display=\'none\'"></div>' +
        '<div class="tline-body"><div class="tline-top"><h3>' + esc(x.role) + '</h3><span class="tline-period">' + x.period + '</span></div>' +
        '<div class="tline-co">' + esc(x.company) + '</div><ul>' + x.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div></article>';
    }).join('') + '</div>';
}

function notesEducation() {
  return '<h2>Education</h2><p class="muted">Learned how to learn.</p><div class="edu">' +
    EDUCATION.map(function (e) {
      return '<div class="edu-card"><div class="edu-per">' + e.period + '</div><h3>' + esc(e.degree) + '</h3><div class="edu-sch">' + esc(e.school) + '</div><span class="pill ok">' + esc(e.note) + '</span></div>';
    }).join('') + '</div>';
}

function notesSkills() {
  var grid = function (list) { return '<div class="sk-grid">' + list.map(function (s) { return '<div class="sk"><img src="' + skillIcon(s[1]) + '" alt="" loading="lazy"><span>' + s[0] + '</span></div>'; }).join('') + '</div>'; };
  return '<h2>Skills &amp; Tools</h2><p class="muted">Worked around these technologies, designed around these tools.</p>' +
    '<h3>Top skills</h3><div class="ab-links">' + PERSON.topSkills.map(function (t) { return '<span class="pill">' + esc(t) + '</span>'; }).join('') + '</div>' +
    '<h3>Development</h3>' + grid(SKILLS.development) + '<h3>Design</h3>' + grid(SKILLS.design) +
    '<h3>Languages &amp; certification</h3><div class="ab-links">' + PERSON.languages.map(function (l) { return '<span class="pill">' + l[0] + ' · ' + l[1] + '</span>'; }).join('') + PERSON.certifications.map(function (c) { return '<span class="pill ok">' + esc(c) + '</span>'; }).join('') + '</div>';
}

function notesContact() {
  var row = function (icon, label, value, action) { return '<button class="ct-row" onclick="' + action + '"><span class="ct-ico">' + sym(icon, 16) + '</span><span class="ct-txt"><i>' + label + '</i><b>' + esc(value) + '</b></span>' + sym('chevR', 14) + '</button>'; };
  return '<h2>Let’s talk</h2><p class="muted">Always open to discussing new products, leadership roles or interesting problems.</p><div class="ct-list">' +
    row('map', 'Location', PERSON.location, "void 0") +
    row('mail', 'Email', PERSON.email, "openOrFocusWindow('mail')") +
    row('link', 'LinkedIn', 'linkedin.com/in/jothibasuofficial', "window.open(PERSON.links.linkedin,'_blank')") +
    row('briefcase', 'GitHub', 'github.com/jothibasuofficial', "window.open(PERSON.links.github,'_blank')") +
    row('briefcase', 'GitHub · Smart Audit', 'github.com/jothibasu-smartaudit', "window.open(PERSON.links.githubWork,'_blank')") +
    row('download', 'Resume', 'Jothibasu_New.pdf', "handleAction('resume')") +
    '</div>';
}
