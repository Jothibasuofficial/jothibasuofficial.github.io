/* Terminal: commands about Jothibasu and his work. */
Object.assign(TERM_RUN, {
  about: function (out) { out(tHead(PERSON.name) + ' — ' + PERSON.role + '\n' + esc(PERSON.bio) + '\n\n' + esc(PERSON.philosophy)); },
  whoami: function (out) { out('jothibasu — ' + PERSON.role + ', currently ' + EXPERIENCE[0].role + ' at ' + EXPERIENCE[0].company); },
  projects: function (out) {
    out(tHead('Projects (' + PROJECTS.length + ')') + '\n' + PROJECTS.map(function (p) { return '  <span class="t-green">' + p.name.padEnd(20) + '</span><span class="t-dim">' + p.kind.padEnd(8) + '</span>' + esc(p.category); }).join('\n') + '\n\n<span class="t-dim">open &lt;name&gt; to Quick Look · e.g. open smart-audit</span>');
  },
  playgrounds: function (out) {
    out(tHead('Playgrounds (' + LABS.length + ')') + '\n' + LABS.map(function (l) { return '  <span style="color:' + l.c1 + '">&#9632;</span> <span class="t-green">' + l.name.padEnd(26) + '</span><span class="t-dim">' + l.topic + '</span>'; }).join('\n'));
  },
  skills: function (out) {
    out(tHead('Development') + '\n  ' + SKILLS.development.map(function (s) { return s[0]; }).join(' · ') + '\n\n' + tHead('Design') + '\n  ' + SKILLS.design.map(function (s) { return s[0]; }).join(' · '));
  },
  experience: function (out) {
    out(EXPERIENCE.map(function (x) { return '<span class="t-green">' + esc(x.role) + '</span> <span class="t-dim">@</span> ' + esc(x.company) + '\n  <span class="t-dim">' + x.period + '</span>'; }).join('\n\n'));
  },
  education: function (out) {
    out(EDUCATION.map(function (e) { return '<span class="t-green">' + esc(e.degree) + '</span>\n  ' + esc(e.school) + ' <span class="t-dim">· ' + e.period + ' · ' + esc(e.note) + '</span>'; }).join('\n\n'));
  },
  writing: function (out) {
    out(ARTICLES.map(function (a) { return '  <span class="t-green">' + esc(a.title) + '</span>\n    <span class="t-dim">' + esc(a.topic) + ' · ' + esc(a.source) + '</span>'; }).join('\n') + '\n\n<span class="t-dim">open books</span>');
  },
  testimonials: function (out) {
    var t2 = TESTIMONIALS[Math.floor(Math.random() * TESTIMONIALS.length)];
    out('<span class="t-dim">“</span>' + esc(t2.text) + '<span class="t-dim">”</span>\n  — <span class="t-green">' + esc(t2.name) + '</span>, ' + esc(t2.role) + ', ' + esc(t2.org) + '\n\n<span class="t-dim">run again for another · open messages</span>');
  },
  contact: function (out) {
    out('  email     <span class="t-blue">' + PERSON.email + '</span>\n  github    <span class="t-blue">' + PERSON.links.github.replace('https://', '') + '</span>\n  github(sa) <span class="t-blue">' + PERSON.links.githubWork.replace('https://', '') + '</span>\n  linkedin  <span class="t-blue">' + PERSON.links.linkedin.replace('https://www.', '') + '</span>\n  medium    <span class="t-blue">' + PERSON.links.medium.replace('https://', '') + '</span>\n\n<span class="t-dim">open mail to write a message</span>');
  },
  resume: function (out) { out('Downloading Jothibasu_New.pdf…'); window.open(PERSON.resume, '_blank'); }
});
TERM_RUN.labs = TERM_RUN.playgrounds;
TERM_RUN.social = TERM_RUN.contact;
