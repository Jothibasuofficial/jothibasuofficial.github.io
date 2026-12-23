/* Terminal: the virtual filesystem. */
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

function termFS() {
  var projects = {}, labs = {}, writing = {};
  PROJECTS.forEach(function (p) { projects[slug(p.name) + '.md'] = { kind: 'project', ref: p }; });
  LABS.forEach(function (l) { labs[slug(l.name) + '.app'] = { kind: 'lab', ref: l }; });
  ARTICLES.forEach(function (a) { writing[slug(a.title).slice(0, 36) + '.txt'] = { kind: 'article', ref: a }; });
  return {
    Projects: projects, Playgrounds: labs, Writing: writing,
    Documents: { 'Jothibasu_Resume.pdf': { kind: 'pdf' }, 'README.md': { kind: 'readme' } },
    Applications: Object.keys(APPS).filter(function (k) { return k !== 'textedit'; }).reduce(function (o, k) { o[APPS[k].name.replace(/\s+/g, '') + '.app'] = { kind: 'app', ref: k }; return o; }, {})
  };
}

function termNode(path) {
  var n = termFS();
  for (var i = 0; i < path.length; i++) { if (!n || n[path[i]] === undefined || n[path[i]].kind) return null; n = n[path[i]]; }
  return n;
}

function termCat(item) {
  if (item.kind === 'project') { var p = item.ref; return tHead('# ' + esc(p.name)) + '  <span class="t-dim">' + esc(p.category) + '</span>\n\n' + esc(p.desc) + '\n\n' + tHead('Role') + '  ' + esc(p.role) + '\n' + tHead('Stack') + ' ' + esc(p.tech.join(', ')) + '\n' + tHead('Features') + '\n' + p.features.map(function (f) { return '  • ' + esc(f[0] + ': ' + f[1]); }).join('\n') + (p.link ? '\n\n' + '<span class="t-blue">' + p.link + '</span>' : ''); }
  if (item.kind === 'lab') return tHead(esc(item.ref.name)) + '\n' + esc(item.ref.desc) + '\n\n<span class="t-dim">open ' + slug(item.ref.name) + '</span>';
  if (item.kind === 'article') return tHead(esc(item.ref.title)) + '\n' + esc(item.ref.desc) + '\n\n<span class="t-blue">' + item.ref.url + '</span>';
  if (item.kind === 'readme') return tHead('# Hello 👋') + '\nThis is an interactive macOS-style portfolio built with vanilla HTML, CSS & JS.\nTry: <span class="t-green">projects</span>, <span class="t-green">open messages</span>, <span class="t-green">sudo hire jothibasu</span>';
  if (item.kind === 'pdf') return '<span class="t-dim">Binary file — use</span> <span class="t-green">resume</span> <span class="t-dim">to download.</span>';
  return '<span class="t-dim">Application bundle</span>';
}

function termOpenItem(item) {
  if (item.kind === 'project') openOrFocusWindow('finder', { project: item.ref.id });
  else if (item.kind === 'lab') openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + item.ref.path.replace('/index.html', '') });
  else if (item.kind === 'article') window.open(item.ref.url, '_blank');
  else if (item.kind === 'pdf') window.open(PERSON.resume, '_blank');
  else if (item.kind === 'app') openOrFocusWindow(item.ref);
  else if (item.kind === 'readme') termPrint(termCat(item));
  termPrint('Opening…');
}

function termNeofetch() {
  var logo = [
    '                    <span class="t-green">\'c.</span>', '                 <span class="t-green">,xNMM.</span>', '               <span class="t-green">.OMMMMo</span>', '               <span class="t-green">OMMM0,</span>',
    '     <span class="t-green">.;loddo:\' loolloddol;.</span>', '   <span class="t-yellow">cKMMMMMMMMMMNWMMMMMMMMMM0:</span>', ' <span class="t-yellow">.KMMMMMMMMMMMMMMMMMMMMMMMWd.</span>',
    ' <span class="t-red">XMMMMMMMMMMMMMMMMMMMMMMMX.</span>', '<span class="t-red">;MMMMMMMMMMMMMMMMMMMMMMMM:</span>', '<span class="t-magenta">:MMMMMMMMMMMMMMMMMMMMMMMM:</span>',
    '<span class="t-magenta">.MMMMMMMMMMMMMMMMMMMMMMMMX.</span>', ' <span class="t-blue">kMMMMMMMMMMMMMMMMMMMMMMMMWd.</span>', ' <span class="t-blue">\'XMMMMMMMMMMMMMMMMMMMMMMMMMMk</span>', '  <span class="t-blue">\'XMMMMMMMMMMMMMMMMMMMMKl.</span>',
    '    <span class="t-blue">\'0MMMMMMMMMMMMMMMMMNd.</span>'];
  var up = Math.max(1, Math.floor((Date.now() - term.started) / 60000));
  var info = [
    '<span class="t-green">jothibasu</span><span class="t-dim">@</span><span class="t-green">macbook-pro</span>', '<span class="t-dim">────────────────────────</span>',
    '<span class="t-yellow">Role</span>       ' + PERSON.role, '<span class="t-yellow">Company</span>    ' + EXPERIENCE[0].company, '<span class="t-yellow">Experience</span> ' + yearsExperience() + '+ years',
    '<span class="t-yellow">Projects</span>   ' + PROJECTS.length + ' shipped · ' + LABS.length + ' playgrounds', '<span class="t-yellow">Stack</span>      React · Node.js · Cloud',
    '<span class="t-yellow">Uptime</span>     ' + up + ' min', '<span class="t-yellow">Shell</span>      zsh 5.9', '<span class="t-yellow">Theme</span>      ' + currentTheme + ' · ' + prefs.accent,
    '<span class="t-yellow">Resolution</span> ' + window.innerWidth + '×' + window.innerHeight, '',
    '<span style="color:#ff5f57">███</span><span style="color:#febc2e">███</span><span style="color:#28c840">███</span><span style="color:#0a84ff">███</span><span style="color:#bf5af2">███</span>'];
  return '<div class="nf"><pre class="nf-logo">' + logo.join('\n') + '</pre><pre class="nf-info">' + info.join('\n') + '</pre></div>';
}
