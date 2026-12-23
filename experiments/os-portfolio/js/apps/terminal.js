// ===== TERMINAL =====
// zsh-style REPL with a small virtual filesystem generated from the portfolio data.
var term = { cwd: [], hist: [], hi: -1, out: null, input: null, started: Date.now(), typing: null };

var TERM_COMMANDS = ['help', 'about', 'whoami', 'ls', 'cd', 'pwd', 'cat', 'open', 'projects', 'playgrounds', 'skills', 'experience', 'education',
  'writing', 'testimonials', 'contact', 'resume', 'theme', 'wallpaper', 'neofetch', 'history', 'date', 'uptime', 'echo', 'clear', 'exit', 'sudo'];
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
  var parts = cmd.split(/\s+/), run = TERM_RUN[parts[0].toLowerCase()];
  if (run) run(termPrint, parts.slice(1)); else termPrint('<span class="t-red">zsh: command not found: ' + esc(parts[0]) + '</span>');
}
