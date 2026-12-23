/* Terminal: shell commands. Each gets out(html) and its arguments. */
var TERM_RUN = Object.assign(Object.create(null), {
  help: function (out) {
    out([tHead('Portfolio commands'), tCmd('about', 'who I am'), tCmd('whoami', 'one-liner'), tCmd('projects', 'production ecosystems'), tCmd('playgrounds', 'interactive labs'),
      tCmd('skills', 'tools & technologies'), tCmd('experience', 'career timeline'), tCmd('education', 'academics'), tCmd('writing', 'articles'), tCmd('testimonials', 'what people say'),
      tCmd('contact', 'ways to reach me'), tCmd('resume', 'download my resume'), '', tHead('Shell'),
      tCmd('ls / cd / cat', 'browse the virtual filesystem'), tCmd('open &lt;name&gt;', 'open an app, project or playground'), tCmd('theme &lt;mode&gt;', 'light | dark | auto'),
      tCmd('wallpaper &lt;n&gt;', WALLPAPERS.map(function (w) { return w.id; }).join(' | ')), tCmd('neofetch', 'system info'), tCmd('history', 'previous commands'), tCmd('clear', 'clear the screen  (⌃L)'), '',
      '<span class="t-dim">Tip: press Tab to autocomplete, ↑ for history.</span>'].join('\n'));
  },
  pwd: function (out) { out('/Users/jothibasu' + (term.cwd.length ? '/' + term.cwd.join('/') : '')); },
  ls: function (out, args) {
    var node = args[0] && termFS()[args[0].replace(/\/$/, '')] && !term.cwd.length ? termFS()[args[0].replace(/\/$/, '')] : termNode(term.cwd);
    if (!node) { out('<span class="t-red">ls: no such file or directory</span>'); return; }
    var names = Object.keys(node);
    out(names.map(function (n) { var isDir = !node[n].kind; return isDir ? '<span class="t-blue">' + n + '/</span>' : n.indexOf('.app') > -1 ? '<span class="t-green">' + n + '</span>' : n; }).join('   '));
  },
  cd: function (out, args) {
    var t = (args[0] || '').replace(/\/$/, '');
    if (!t || t === '~' || t === '/') term.cwd = [];
    else if (t === '..') term.cwd.pop();
    else if (!term.cwd.length && termFS()[t] && !termFS()[t].kind) term.cwd = [t];
    else out('<span class="t-red">cd: no such file or directory: ' + esc(t) + '</span>');
  },
  cat: function (out, args) {
    var f = args[0], dir = termNode(term.cwd) || {};
    if (!f) { out('<span class="t-red">usage: cat &lt;file&gt;</span>'); return; }
    var item = dir[f];
    if (!item || !item.kind) { out('<span class="t-red">cat: ' + esc(f) + ': No such file</span>'); return; }
    out(termCat(item));
  },
  open: function (out, args) {
    var name = (args.join(' ') || '').trim();
    if (!name) { out('<span class="t-red">usage: open &lt;app | file&gt;</span>'); return; }
    var dir2 = termNode(term.cwd) || {};
    if (dir2[name] && dir2[name].kind) { termOpenItem(dir2[name]); return; }
    var key = name.toLowerCase().replace(/\.app$/, '');
    var aliases = { contact: 'mail', about: 'notes', textedit: 'notes', 'system settings': 'settings', writing: 'books', testimonials: 'messages', projects: 'finder' };
    var id = APPS[key] ? key : aliases[key];
    if (id) { openOrFocusWindow(id, id === 'finder' && key === 'projects' ? { loc: 'projects' } : undefined); out('Opening ' + APPS[id].name + '…'); return; }
    var p = PROJECTS.find(function (x) { return slug(x.name) === slug(key); });
    if (p) { openOrFocusWindow('finder', { project: p.id }); out('Opening ' + esc(p.name) + '…'); return; }
    var l = LABS.find(function (x) { return slug(x.name) === slug(key); });
    if (l) { openOrFocusWindow('safari', { url: 'jothibasuofficial.github.io/' + l.path.replace('/index.html', '') }); out('Opening ' + esc(l.name) + '…'); return; }
    out('<span class="t-red">open: ' + esc(name) + ': not found</span>');
  },
  theme: function (out, args) {
    var m = (args[0] || '').toLowerCase();
    if (['light', 'dark', 'auto'].indexOf(m) === -1) { out('usage: theme <light|dark|auto>   <span class="t-dim">(current: ' + prefs.theme + ')</span>'); return; }
    setThemePref(m); out('Appearance set to ' + m + '.');
  },
  wallpaper: function (out, args) {
    var w = (args[0] || '').toLowerCase();
    if (!setWallpaper(w)) out('usage: wallpaper <' + WALLPAPERS.map(function (x) { return x.id; }).join('|') + '>   <span class="t-dim">(current: ' + prefs.wallpaper + ')</span>'); else out('Wallpaper set to ' + w + '.');
  },
  neofetch: function (out) { out(termNeofetch()); },
  history: function (out) {
    out(term.hist.slice().reverse().map(function (h, i) { return '  <span class="t-dim">' + String(i + 1).padStart(3) + '</span>  ' + esc(h); }).join('\n'));
  },
  date: function (out) { out(new Date().toString()); },
  uptime: function (out) { var s = Math.floor((Date.now() - term.started) / 1000); out('up ' + Math.floor(s / 60) + ' min, ' + (s % 60) + ' sec, 1 user'); },
  echo: function (out, args) { out(esc(args.join(' '))); },
  clear: function (out) { if (term.out) term.out.innerHTML = ''; },
  exit: function (out) { closeWindow('terminal'); },
  sudo: function (out, args) {
    if (/hire/.test(args.join(' '))) { out('<span class="t-green">[sudo] permission granted ✓</span>\nBest decision of the quarter. Opening Mail…'); setTimeout(function () { openOrFocusWindow('mail', { subject: 'Let’s work together', body: 'Hi Jothibasu,\n\nI found your portfolio and would love to talk.\n' }); }, 700); }
    else out('<span class="t-red">jothibasu is not in the sudoers file. This incident will be reported.</span>  <span class="t-dim">(try: sudo hire jothibasu)</span>');
  }
});
