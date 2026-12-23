// ===== NOTES (About me, experience, education, skills, contact) =====
var notesState = { note: 'about' };

var NOTE_LIST = [
  { id: 'about',      title: 'About Me',        snip: 'Co-Founder & CTSO',  sym: 'person' },
  { id: 'experience', title: 'Experience',      snip: 'Smart Audit · Strakin · Search Anything', sym: 'briefcase' },
  { id: 'education',  title: 'Education',       snip: 'Chennai Institute of Technology', sym: 'cap' },
  { id: 'skills',     title: 'Skills & Tools',  snip: 'Development, cloud and design', sym: 'wrench' },
  { id: 'contact',    title: 'Contact',         snip: PERSON.email, sym: 'mail' }
];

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
