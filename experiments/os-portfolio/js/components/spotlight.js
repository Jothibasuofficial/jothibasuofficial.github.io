// ===== SPOTLIGHT SEARCH =====
var spotlightOpen = false;
var spotlightFocused = -1;
var spotlightItems = [];

var SPOTLIGHT_APPS = [
  { name: 'Finder', icon: '📂', desc: 'File Manager', action: function () { openOrFocusWindow('finder'); } },
  { name: 'TextEdit', icon: '📝', desc: 'About Jothibasu', action: function () { openOrFocusWindow('textedit'); } },
  { name: 'Safari', icon: '🧭', desc: 'Web Browser', action: function () { openOrFocusWindow('safari'); } },
  { name: 'Terminal', icon: '💻', desc: 'Command Line', action: function () { openOrFocusWindow('terminal'); } },
  { name: 'Contact', icon: '✉️', desc: 'Get In Touch', action: function () { openOrFocusWindow('contact'); } }
];

function openSpotlight() {
  var sl = document.getElementById('spotlight');
  if (!sl) return;
  sl.classList.add('open');
  spotlightOpen = true;
  setTimeout(function () {
    var input = document.getElementById('spotlight-input');
    if (input) input.focus();
  }, 50);
  spotlightSearch('');
}

function closeSpotlight() {
  var sl = document.getElementById('spotlight');
  if (sl) sl.classList.remove('open');
  var input = document.getElementById('spotlight-input');
  if (input) input.value = '';
  var res = document.getElementById('spotlight-results');
  if (res) res.innerHTML = '';
  spotlightOpen = false;
  spotlightFocused = -1;
  spotlightItems = [];
}

function spotlightSearch(q) {
  q = (q || '').toLowerCase().trim();
  var results = document.getElementById('spotlight-results');
  if (!results) return;
  spotlightItems = [];
  spotlightFocused = -1;
  var html = '';

  // Match Apps
  var matchedApps = SPOTLIGHT_APPS.filter(function (a) {
    return !q || a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q);
  });
  if (matchedApps.length) {
    html += '<div class="sr-section"><div class="sr-section-title">Applications</div>';
    matchedApps.forEach(function (a) {
      var idx = spotlightItems.length;
      spotlightItems.push(a.action);
      html += '<div class="sr-item" data-idx="' + idx + '" onclick="spotlightActivate(' + idx + ')">' +
        '<div class="sr-item-icon">' + a.icon + '</div>' +
        '<div><div class="sr-item-name">' + a.name + '</div><div class="sr-item-desc">' + a.desc + '</div></div></div>';
    });
    html += '</div>';
  }

  // Match Projects
  var matchedProjects = (typeof PROJECTS !== 'undefined' ? PROJECTS : []).filter(function (p) {
    return !q || p.name.toLowerCase().includes(q) || p.kind.toLowerCase().includes(q) || p.stack.toLowerCase().includes(q);
  });
  if (matchedProjects.length && q) {
    html += '<div class="sr-section"><div class="sr-section-title">Projects</div>';
    matchedProjects.slice(0, 5).forEach(function (p) {
      var idx = spotlightItems.length;
      var captured = p;
      spotlightItems.push(function () {
        openOrFocusWindow('finder');
        setTimeout(function () { openProjectDetail(captured); }, 300);
      });
      html += '<div class="sr-item" data-idx="' + idx + '" onclick="spotlightActivate(' + idx + ')">' +
        '<div class="sr-item-icon">' + p.icon + '</div>' +
        '<div><div class="sr-item-name">' + p.name + '</div><div class="sr-item-desc">' + p.kind + ' · ' + p.stack + '</div></div></div>';
    });
    html += '</div>';
  }

  // Match Actions
  var actions = [];
  if (!q || 'dark'.includes(q)) actions.push({ name: 'Enable Dark Mode', icon: '🌙', action: function () { if (currentTheme !== 'dark') toggleTheme(); } });
  if (!q || 'light'.includes(q)) actions.push({ name: 'Enable Light Mode', icon: '☀️', action: function () { if (currentTheme !== 'light') toggleTheme(); } });
  if (!q || 'lock'.includes(q)) actions.push({ name: 'Lock Screen', icon: '🔒', action: function () { openLockScreen(); } });
  if (!q || 'portfolio'.includes(q)) actions.push({ name: 'Open Portfolio', icon: '🏠', action: function () { window.location.href = '../../index.html'; } });

  if (actions.length) {
    html += '<div class="sr-section"><div class="sr-section-title">Actions</div>';
    actions.forEach(function (a) {
      var idx = spotlightItems.length;
      spotlightItems.push(a.action);
      html += '<div class="sr-item" data-idx="' + idx + '" onclick="spotlightActivate(' + idx + ')">' +
        '<div class="sr-item-icon">' + a.icon + '</div>' +
        '<div><div class="sr-item-name">' + a.name + '</div></div></div>';
    });
    html += '</div>';
  }

  results.innerHTML = html;
}

function spotlightActivate(idx) {
  if (spotlightItems[idx]) spotlightItems[idx]();
  closeSpotlight();
}

function spotlightKeydown(e) {
  var items = document.querySelectorAll('#spotlight-results .sr-item');
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    spotlightFocused = Math.min(spotlightFocused + 1, items.length - 1);
    updateSpotlightFocus(items);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    spotlightFocused = Math.max(spotlightFocused - 1, 0);
    updateSpotlightFocus(items);
  } else if (e.key === 'Enter') {
    if (spotlightFocused >= 0 && items[spotlightFocused]) {
      var idx = parseInt(items[spotlightFocused].getAttribute('data-idx'));
      spotlightActivate(idx);
    }
  } else if (e.key === 'Escape') {
    closeSpotlight();
  }
}

function updateSpotlightFocus(items) {
  items.forEach(function (it, i) {
    it.classList.toggle('focused', i === spotlightFocused);
  });
}
