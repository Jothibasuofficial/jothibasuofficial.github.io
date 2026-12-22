// ===== TERMINAL =====
// zsh-style REPL with a small virtual filesystem generated from the portfolio data.
var term = { cwd: [], hist: [], hi: -1, out: null, input: null, started: Date.now(), typing: null };

var TERM_COMMANDS = ['help', 'about', 'whoami', 'ls', 'cd', 'pwd', 'cat', 'open', 'projects', 'playgrounds', 'skills', 'experience', 'education',
  'writing', 'testimonials', 'contact', 'resume', 'theme', 'wallpaper', 'neofetch', 'history', 'date', 'uptime', 'echo', 'clear', 'exit', 'sudo'];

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
function termPrompt() { return '<span class="t-user">jothibasu</span><span class="t-dim">@</span><span class="t-host">macbook-pro</span> <span class="t-path">' + (term.cwd.length ? '~/' + term.cwd.join('/') : '~') + '</span> <span class="t-sig">%</span> '; }

function getTerminalContent() {
  return '<div class="tm-bar win-drag"><div class="tm-title">' + sym('folder', 13) + ' jothibasu — -zsh — 80×24</div></div>' +
    '<div class="tm-scroll" id="tm-scroll" onclick="termFocus()">' +
      '<div class="tm-out" id="tm-out"></div>' +
      '<div class="tm-line"><span id="tm-prompt"></span><input class="tm-input" id="tm-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Terminal input" onkeydown="termKeydown(event)"></div>' +
    '</div>';
}

function termFocus() { var s = window.getSelection && window.getSelection(); if (s && s.toString()) return; if (term.input) term.input.focus({ preventScroll: true }); }
function terminalOpen() { termFocus(); }

function initTerminal() {
  term.out = document.getElementById('tm-out');
  term.input = document.getElementById('tm-input');
  term.cwd = [];
  term.started = term.started || Date.now();
  document.getElementById('tm-prompt').innerHTML = termPrompt();
  var d = new Date();
  termPrint('<span class="t-dim">Last login: ' + d.toDateString().slice(0, 10) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' on ttys001</span>\nType <span class="t-green">help</span> to see what you can do.\n');
  termFocus();
  // Typed intro: shows how it works, cancelled the moment the visitor types.
  var cmd = 'neofetch', i = 0;
  term.typing = setInterval(function () {
    if (!term.input || !document.body.contains(term.input)) { clearInterval(term.typing); return; }
    if (i < cmd.length) { term.input.value += cmd[i++]; return; }
    clearInterval(term.typing); term.typing = null;
    var v = term.input.value; term.input.value = '';
    termExec(v);
  }, 85);
}

function termPrint(html) {
  if (!term.out) return;
  var d = document.createElement('div');
  d.className = 'tm-row';
  d.innerHTML = html;
  term.out.appendChild(d);
  var s = document.getElementById('tm-scroll');
  if (s) s.scrollTop = s.scrollHeight;
}

function termExec(cmd) {
  termPrint(termPrompt() + esc(cmd));
  var c = cmd.trim();
  if (c) { term.hist.unshift(c); term.hi = -1; termRun(c); }
  var p = document.getElementById('tm-prompt'); if (p) p.innerHTML = termPrompt();
}

function termKeydown(e) {
  var inp = term.input;
  if (term.typing) { clearInterval(term.typing); term.typing = null; if (e.key.length === 1) inp.value = ''; }
  if (e.key === 'Enter') { var v = inp.value; inp.value = ''; termExec(v); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (term.hi < term.hist.length - 1) inp.value = term.hist[++term.hi]; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); if (term.hi > 0) inp.value = term.hist[--term.hi]; else { term.hi = -1; inp.value = ''; } }
  else if (e.key === 'Tab') { e.preventDefault(); termTab(); }
  else if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); term.out.innerHTML = ''; }
  else if (e.ctrlKey && e.key.toLowerCase() === 'c') { e.preventDefault(); termPrint(termPrompt() + esc(inp.value) + '<span class="t-dim">^C</span>'); inp.value = ''; }
}

function termTab() {
  var inp = term.input, val = inp.value;
  var parts = val.split(/\s+/);
  var cands;
  if (parts.length <= 1) cands = TERM_COMMANDS;
  else {
    var base = parts[0];
    if (base === 'cd') cands = Object.keys(termFS()).filter(function () { return !term.cwd.length; }).concat(['..']);
    else if (base === 'cat' || base === 'open') cands = Object.keys(termNode(term.cwd) || {}).concat(Object.keys(APPS).filter(function (k) { return k !== 'textedit'; }));
    else if (base === 'theme') cands = ['light', 'dark', 'auto'];
    else if (base === 'wallpaper') cands = WALLPAPERS.map(function (w) { return w.id; });
    else cands = [];
  }
  var last = parts[parts.length - 1];
  var m = cands.filter(function (c) { return c.toLowerCase().indexOf(last.toLowerCase()) === 0; });
  if (m.length === 1) { parts[parts.length - 1] = m[0]; inp.value = parts.join(' ') + (parts.length === 1 ? ' ' : ''); }
  else if (m.length > 1) { termPrint(termPrompt() + esc(val)); termPrint('<span class="t-dim">' + m.map(esc).join('   ') + '</span>'); }
}

function tHead(s) { return '<span class="t-yellow">' + s + '</span>'; }
function tCmd(c, d) { return '  <span class="t-green">' + c + '</span>' + ' '.repeat(Math.max(1, 16 - c.replace(/&lt;|&gt;/g, '.').length)) + '<span class="t-dim">' + d + '</span>'; }

function termRun(cmd) {
  var parts = cmd.split(/\s+/), base = parts[0].toLowerCase(), args = parts.slice(1);
  var out = termPrint;
  switch (base) {
    case 'help':
      out([tHead('Portfolio commands'), tCmd('about', 'who I am'), tCmd('whoami', 'one-liner'), tCmd('projects', 'production ecosystems'), tCmd('playgrounds', 'interactive labs'),
        tCmd('skills', 'tools & technologies'), tCmd('experience', 'career timeline'), tCmd('education', 'academics'), tCmd('writing', 'articles'), tCmd('testimonials', 'what people say'),
        tCmd('contact', 'ways to reach me'), tCmd('resume', 'download my resume'), '', tHead('Shell'),
        tCmd('ls / cd / cat', 'browse the virtual filesystem'), tCmd('open &lt;name&gt;', 'open an app, project or playground'), tCmd('theme &lt;mode&gt;', 'light | dark | auto'),
        tCmd('wallpaper &lt;n&gt;', WALLPAPERS.map(function (w) { return w.id; }).join(' | ')), tCmd('neofetch', 'system info'), tCmd('history', 'previous commands'), tCmd('clear', 'clear the screen  (⌃L)'), '',
        '<span class="t-dim">Tip: press Tab to autocomplete, ↑ for history.</span>'].join('\n'));
      break;
    case 'about': out(tHead(PERSON.name) + ' — ' + PERSON.role + '\n' + esc(PERSON.bio) + '\n\n' + esc(PERSON.philosophy)); break;
    case 'whoami': out('jothibasu — ' + PERSON.role + ', currently ' + EXPERIENCE[0].role + ' at ' + EXPERIENCE[0].company); break;
    case 'pwd': out('/Users/jothibasu' + (term.cwd.length ? '/' + term.cwd.join('/') : '')); break;
    case 'ls': {
      var node = args[0] && termFS()[args[0].replace(/\/$/, '')] && !term.cwd.length ? termFS()[args[0].replace(/\/$/, '')] : termNode(term.cwd);
      if (!node) { out('<span class="t-red">ls: no such file or directory</span>'); break; }
      var names = Object.keys(node);
      out(names.map(function (n) { var isDir = !node[n].kind; return isDir ? '<span class="t-blue">' + n + '/</span>' : n.indexOf('.app') > -1 ? '<span class="t-green">' + n + '</span>' : n; }).join('   '));
      break;
    }
    case 'cd': {
      var t = (args[0] || '').replace(/\/$/, '');
      if (!t || t === '~' || t === '/') term.cwd = [];
      else if (t === '..') term.cwd.pop();
      else if (!term.cwd.length && termFS()[t] && !termFS()[t].kind) term.cwd = [t];
      else out('<span class="t-red">cd: no such file or directory: ' + esc(t) + '</span>');
      break;
    }
    case 'cat': {
      var f = args[0], dir = termNode(term.cwd) || {};
      if (!f) { out('<span class="t-red">usage: cat &lt;file&gt;</span>'); break; }
      var item = dir[f];
      if (!item || !item.kind) { out('<span class="t-red">cat: ' + esc(f) + ': No such file</span>'); break; }
      out(termCat(item));
      break;
    }
    case 'open': {
      var name = (args.join(' ') || '').trim();
      if (!name) { out('<span class="t-red">usage: open &lt;app | file&gt;</span>'); break; }
      var dir2 = termNode(term.cwd) || {};
      if (dir2[name] && dir2[name].kind) { termOpenItem(dir2[name]); break; }
      var key = name.toLowerCase().replace(/\.app$/, '');
      var aliases = { contact: 'mail', about: 'notes', textedit: 'notes', 'system settings': 'settings', writing: 'books', testimonials: 'messages', projects: 'finder' };
      var id = APPS[key] ? key : aliases[key];
      if (id) { openOrFocusWindow(id, id === 'finder' && key === 'projects' ? { loc: 'projects' } : undefined); out('Opening ' + APPS[id].name + '…'); break; }
      var p = PROJECTS.find(function (x) { return slug(x.name) === slug(key); });
      if (p) { openOrFocusWindow('finder', { project: p.id }); out('Opening ' + esc(p.name) + '…'); break; }
      var l = LABS.find(function (x) { return slug(x.name) === slug(key); });
      if (l) { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace('/index.html', '') }); out('Opening ' + esc(l.name) + '…'); break; }
      out('<span class="t-red">open: ' + esc(name) + ': not found</span>');
      break;
    }
    case 'projects':
      out(tHead('Projects (' + PROJECTS.length + ')') + '\n' + PROJECTS.map(function (p) { return '  <span class="t-green">' + p.name.padEnd(20) + '</span><span class="t-dim">' + p.kind.padEnd(8) + '</span>' + esc(p.category); }).join('\n') + '\n\n<span class="t-dim">open &lt;name&gt; to Quick Look · e.g. open smart-audit</span>');
      break;
    case 'playgrounds': case 'labs':
      out(tHead('Playgrounds (' + LABS.length + ')') + '\n' + LABS.map(function (l) { return '  <span style="color:' + l.c1 + '">&#9632;</span> <span class="t-green">' + l.name.padEnd(26) + '</span><span class="t-dim">' + l.topic + '</span>'; }).join('\n'));
      break;
    case 'skills':
      out(tHead('Development') + '\n  ' + SKILLS.development.map(function (s) { return s[0]; }).join(' · ') + '\n\n' + tHead('Design') + '\n  ' + SKILLS.design.map(function (s) { return s[0]; }).join(' · '));
      break;
    case 'experience':
      out(EXPERIENCE.map(function (x) { return '<span class="t-green">' + esc(x.role) + '</span> <span class="t-dim">@</span> ' + esc(x.company) + '\n  <span class="t-dim">' + x.period + '</span>'; }).join('\n\n'));
      break;
    case 'education':
      out(EDUCATION.map(function (e) { return '<span class="t-green">' + esc(e.degree) + '</span>\n  ' + esc(e.school) + ' <span class="t-dim">· ' + e.period + ' · ' + esc(e.note) + '</span>'; }).join('\n\n'));
      break;
    case 'writing':
      out(ARTICLES.map(function (a) { return '  <span class="t-green">' + esc(a.title) + '</span>\n    <span class="t-dim">' + esc(a.topic) + ' · ' + esc(a.source) + '</span>'; }).join('\n') + '\n\n<span class="t-dim">open books</span>');
      break;
    case 'testimonials': {
      var t2 = TESTIMONIALS[Math.floor(Math.random() * TESTIMONIALS.length)];
      out('<span class="t-dim">“</span>' + esc(t2.text) + '<span class="t-dim">”</span>\n  — <span class="t-green">' + esc(t2.name) + '</span>, ' + esc(t2.role) + ', ' + esc(t2.org) + '\n\n<span class="t-dim">run again for another · open messages</span>');
      break;
    }
    case 'contact': case 'social':
      out('  email     <span class="t-blue">' + PERSON.email + '</span>\n  github    <span class="t-blue">' + PERSON.links.github.replace('https://', '') + '</span>\n  github(sa) <span class="t-blue">' + PERSON.links.githubWork.replace('https://', '') + '</span>\n  linkedin  <span class="t-blue">' + PERSON.links.linkedin.replace('https://www.', '') + '</span>\n  medium    <span class="t-blue">' + PERSON.links.medium.replace('https://', '') + '</span>\n\n<span class="t-dim">open mail to write a message</span>');
      break;
    case 'resume': out('Downloading Jothibasu_New.pdf…'); window.open(PERSON.resume, '_blank'); break;
    case 'theme': {
      var m = (args[0] || '').toLowerCase();
      if (['light', 'dark', 'auto'].indexOf(m) === -1) { out('usage: theme <light|dark|auto>   <span class="t-dim">(current: ' + prefs.theme + ')</span>'); break; }
      setThemePref(m); out('Appearance set to ' + m + '.');
      break;
    }
    case 'wallpaper': {
      var w = (args[0] || '').toLowerCase();
      if (!setWallpaper(w)) out('usage: wallpaper <' + WALLPAPERS.map(function (x) { return x.id; }).join('|') + '>   <span class="t-dim">(current: ' + prefs.wallpaper + ')</span>'); else out('Wallpaper set to ' + w + '.');
      break;
    }
    case 'neofetch': out(termNeofetch()); break;
    case 'history': out(term.hist.slice().reverse().map(function (h, i) { return '  <span class="t-dim">' + String(i + 1).padStart(3) + '</span>  ' + esc(h); }).join('\n')); break;
    case 'date': out(new Date().toString()); break;
    case 'uptime': { var s = Math.floor((Date.now() - term.started) / 1000); out('up ' + Math.floor(s / 60) + ' min, ' + (s % 60) + ' sec, 1 user'); break; }
    case 'echo': out(esc(args.join(' '))); break;
    case 'clear': if (term.out) term.out.innerHTML = ''; break;
    case 'exit': closeWindow('terminal'); break;
    case 'sudo':
      if (/hire/.test(args.join(' '))) { out('<span class="t-green">[sudo] permission granted ✓</span>\nBest decision of the quarter. Opening Mail…'); setTimeout(function () { openOrFocusWindow('mail', { subject: 'Let’s work together', body: 'Hi Jothibasu,\n\nI found your portfolio and would love to talk.\n' }); }, 700); }
      else out('<span class="t-red">jothibasu is not in the sudoers file. This incident will be reported.</span>  <span class="t-dim">(try: sudo hire jothibasu)</span>');
      break;
    default: out('<span class="t-red">zsh: command not found: ' + esc(parts[0]) + '</span>');
  }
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
