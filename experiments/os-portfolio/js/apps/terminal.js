// ===== TERMINAL APP CONTROLLER =====
var termHistory = [];
var termHistIdx = -1;
var termOutput = null;
var termInput = null;

var TERM_COMMANDS = ['help', 'about', 'projects', 'skills', 'contact', 'clear', 'ls', 'pwd', 'date', 'echo', 'whoami', 'open', 'theme', 'neofetch'];

function getTerminalContent() {
  return '<div class="terminal-output" id="term-output"></div>' +
    '<div class="terminal-input-row">' +
      '<span class="term-prompt" id="term-prompt">jothibasu@golden-gate ~ % </span>' +
      '<input class="terminal-input" id="term-input" autocomplete="off" autocorrect="off" spellcheck="false" ' +
        'onkeydown="termKeydown(event)" placeholder="">' +
    '</div>';
}

function initTerminal() {
  termOutput = document.getElementById('term-output');
  termInput = document.getElementById('term-input');
  if (!termOutput || !termInput) return;

  var termWin = document.getElementById('win-terminal');
  if (termWin) {
    termWin.addEventListener('click', function () {
      if (termInput) termInput.focus();
    });
  }

  termPrint(
    '<span class="term-green">╭──────────────────────────────────────────────────────╮</span>\n' +
    '<span class="term-green">│</span>  <span class="term-cyan">macOS</span> — <span class="term-yellow">Jothibasu</span>       <span class="term-green">│</span>\n' +
    '<span class="term-green">╰──────────────────────────────────────────────────────╯</span>\n' +
    '\n' +
    '<span class="term-dim">  OS:</span>     macOS (ARM64)\n' +
    '<span class="term-dim">  Host:</span>   MacBook Pro — Apple Silicon\n' +
    '<span class="term-dim">  Shell:</span>  zsh 5.9\n' +
    '<span class="term-dim">  User:</span>   <span class="term-blue">jothibasu</span>\n' +
    '<span class="term-dim">  Role:</span>   Full Stack Engineer &amp; CTO\n' +
    '<span class="term-dim">  Stack:</span>  React · Node.js · TypeScript · Cloud\n' +
    '\n' +
    'Type <span class="term-green">help</span> for available commands.\n'
  );
  termInput.focus();
}

function termPrint(html) {
  if (!termOutput) return;
  var div = document.createElement('div');
  div.innerHTML = html;
  termOutput.appendChild(div);
  termOutput.scrollTop = termOutput.scrollHeight;
}

function termKeydown(e) {
  if (!termInput) return;
  if (e.key === 'Enter') {
    var cmd = termInput.value.trim();
    termInput.value = '';
    if (cmd) {
      termHistory.unshift(cmd);
      termHistIdx = -1;
    }
    termPrint('<span class="term-green">jothibasu@golden-gate ~ %</span> ' + escHTML(cmd));
    termRun(cmd);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (termHistIdx < termHistory.length - 1) {
      termHistIdx++;
      termInput.value = termHistory[termHistIdx] || '';
    }
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (termHistIdx > 0) {
      termHistIdx--;
      termInput.value = termHistory[termHistIdx] || '';
    } else {
      termHistIdx = -1;
      termInput.value = '';
    }
  } else if (e.key === 'Tab') {
    e.preventDefault();
    termTabComplete();
  }
}

function escHTML(s) {
  return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function termTabComplete() {
  if (!termInput) return;
  var val = termInput.value;
  var matches = TERM_COMMANDS.filter(function (c) {
    return c.startsWith(val);
  });
  if (matches.length === 1) termInput.value = matches[0];
  else if (matches.length > 1) termPrint(matches.join('  '));
}

function termRun(cmd) {
  if (!cmd) return;
  var parts = cmd.split(/\s+/);
  var base = parts[0].toLowerCase();
  var args = parts.slice(1);

  switch (base) {
    case 'help':
      termPrint('Available commands:\n' +
        '  <span class="term-green">about</span>      — About Jothibasu\n' +
        '  <span class="term-green">projects</span>   — List all projects\n' +
        '  <span class="term-green">skills</span>     — Tech stack\n' +
        '  <span class="term-green">contact</span>    — Contact info\n' +
        '  <span class="term-green">ls</span>         — List directory\n' +
        '  <span class="term-green">pwd</span>        — Print working directory\n' +
        '  <span class="term-green">date</span>       — Current date/time\n' +
        '  <span class="term-green">whoami</span>     — Current user\n' +
        '  <span class="term-green">echo &lt;text&gt;</span> — Print text\n' +
        '  <span class="term-green">open &lt;app&gt;</span>  — Open app (finder, safari, textedit, contact)\n' +
        '  <span class="term-green">theme &lt;dark|light&gt;</span> — Switch theme\n' +
        '  <span class="term-green">neofetch</span>   — System info\n' +
        '  <span class="term-green">clear</span>      — Clear terminal\n');
      break;
    case 'about':
      termPrint('<span class="term-yellow">Jothibasu</span>\nFull Stack Engineer &amp; CTO\nWith over a decade of multi-disciplinary experience, I bridge the gap between complex architectural requirements and high-performance execution.\nCurrently CTO at Smart Audit Pvt Ltd.\n');
      break;
    case 'projects':
      var plist = (typeof PROJECTS !== 'undefined' ? PROJECTS : []).map(function (p) {
        return '  <span class="term-blue">' + p.icon + '</span> <span class="term-green">' + p.name + '</span> <span class="term-dim">(' + p.kind + ' · ' + p.stack + ')</span>';
      }).join('\n');
      termPrint('Projects (' + (typeof PROJECTS !== 'undefined' ? PROJECTS.length : 0) + '):\n' + plist + '\n\nDouble-click any project in Finder for details.\n');
      break;
    case 'skills':
      termPrint('Tech Stack:\n' + (typeof SKILLS !== 'undefined' ? SKILLS : []).map(function (row) {
        return '  ' + row.join(' · ');
      }).join('\n') + '\n');
      break;
    case 'contact':
      termPrint('📧 jothibasuofficial@gmail.com\n🔗 github.com/jothibasuofficial\n💼 linkedin.com/in/jothibasuofficial\n\nUse <span class="term-green">open contact</span> to open the contact form.\n');
      break;
    case 'clear':
      if (termOutput) termOutput.innerHTML = '';
      break;
    case 'ls':
      termPrint('<span class="term-blue">Desktop/</span>  <span class="term-blue">Documents/</span>  <span class="term-blue">Downloads/</span>  <span class="term-blue">Projects/</span>\nFinder.app  Safari.app  TextEdit.app  Terminal.app\n');
      break;
    case 'pwd':
      termPrint('/Users/jothibasu\n');
      break;
    case 'date':
      termPrint(new Date().toString() + '\n');
      break;
    case 'whoami':
      termPrint('jothibasu\n');
      break;
    case 'echo':
      termPrint(escHTML(args.join(' ')) + '\n');
      break;
    case 'open':
      var app = (args[0] || '').toLowerCase();
      if (app === 'finder') { openOrFocusWindow('finder'); termPrint('Opening Finder...\n'); }
      else if (app === 'safari') { openOrFocusWindow('safari'); termPrint('Opening Safari...\n'); }
      else if (app === 'textedit' || app === 'about') { openOrFocusWindow('textedit'); termPrint('Opening TextEdit...\n'); }
      else if (app === 'contact') { openOrFocusWindow('contact'); termPrint('Opening Contact...\n'); }
      else if (app === 'terminal') { termPrint('Terminal is already open.\n'); }
      else termPrint('<span class="term-red">open: ' + escHTML(app) + ': application not found</span>\nTry: finder, safari, textedit, contact\n');
      break;
    case 'theme':
      var mode = (args[0] || '').toLowerCase();
      if (mode === 'dark' && currentTheme !== 'dark') toggleTheme();
      else if (mode === 'light' && currentTheme !== 'light') toggleTheme();
      else if (!mode) termPrint('<span class="term-red">Usage: theme dark|light</span>\n');
      termPrint('Theme set to: ' + currentTheme + '\n');
      break;
    case 'neofetch':
      termPrint(
        '<span class="term-green">         #####       </span> <span class="term-green">jothibasu</span>@<span class="term-cyan">golden-gate</span>\n' +
        '<span class="term-green">        #######      </span> ───────────────────────\n' +
        '<span class="term-green">        ##O#O##      </span> <span class="term-yellow">OS:</span>     macOS\n' +
        '<span class="term-green">        #######      </span> <span class="term-yellow">Host:</span>   MacBook Pro (ARM64)\n' +
        '<span class="term-green">      ###########    </span> <span class="term-yellow">Kernel:</span> Darwin 27.0.0\n' +
        '<span class="term-green">     #############   </span> <span class="term-yellow">Shell:</span>  zsh 5.9\n' +
        '<span class="term-green">    ###############  </span> <span class="term-yellow">DE:</span>     Liquid Glass\n' +
        '<span class="term-green">   ######   ####### </span> <span class="term-yellow">Theme:</span>  ' + currentTheme + '\n' +
        '                     <span class="term-yellow">CPU:</span>    Apple M4 Pro\n' +
        '                     <span class="term-yellow">Memory:</span> 48 GB LPDDR5\n\n'
      );
      break;
    default:
      termPrint('<span class="term-red">zsh: command not found: ' + escHTML(cmd) + '</span>\nType <span class="term-green">help</span> for available commands.\n');
  }
}
