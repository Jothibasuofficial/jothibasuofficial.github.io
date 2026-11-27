// ===== FINDER APP CONTROLLER =====
var visitedProjects = new Set();

function getFinderContent() {
  return '<div class="finder-sidebar" id="finder-sidebar">' +
    '<div class="fs-section-title">Favorites</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'recents\')">' +
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.3"/><polyline points="8,4.5 8,8 10.5,9.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg> Recents' +
    '</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'about\')">' +
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="6" r="2.2" stroke="currentColor" stroke-width="1.3"/><path d="M4 12.8c.8-2 2.3-3 4-3s3.2 1 4 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg> About Me' +
    '</div>' +
    '<div class="fs-row selected" onclick="selectFSRow(this, \'projects\')">' +
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M1.5 4.5A1.5 1.5 0 013 3h3.5l1.5 2H13a1.5 1.5 0 011.5 1.5v6A1.5 1.5 0 0113 14H3a1.5 1.5 0 01-1.5-1.5v-8z" stroke="currentColor" stroke-width="1.3" fill="none"/></svg> Projects' +
    '</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'downloads\')">' +
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.3"/><path d="M8 4.5v6M5.5 8l2.5 2.5L10.5 8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg> Downloads' +
    '</div>' +
    '<div class="fs-section-title">Locations</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'macintosh-hd\')">' +
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="4.5" width="13" height="7.5" rx="1.5" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="8.2" r="1" fill="currentColor"/></svg> Macintosh HD' +
    '</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'network\')">' +
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.3"/><ellipse cx="8" cy="8" rx="2.8" ry="6.2" stroke="currentColor" stroke-width="1.1"/><line x1="1.8" y1="8" x2="14.2" y2="8" stroke="currentColor" stroke-width="1.2"/></svg> Network' +
    '</div>' +
    '<div class="fs-section-title">Tags</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'tag-blue\')"><div class="fs-tag-dot" style="background:#007AFF"></div> Blue</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'tag-green\')"><div class="fs-tag-dot" style="background:#34C759"></div> Green</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'tag-orange\')"><div class="fs-tag-dot" style="background:#FF9F0A"></div> Orange</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'tag-purple\')"><div class="fs-tag-dot" style="background:#5856D6"></div> Purple</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'tag-pink\')"><div class="fs-tag-dot" style="background:#FF2D55"></div> Pink</div>' +
    '<div class="fs-row" onclick="selectFSRow(this, \'tag-yellow\')"><div class="fs-tag-dot" style="background:#FFD60A"></div> Yellow</div>' +
  '</div>' +
  '<div class="finder-main">' +
    '<div class="finder-toolbar">' +
      '<button class="ft-btn" disabled title="Back"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M10 3.5L5.5 8l4.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<button class="ft-btn" disabled title="Forward"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M6 3.5L10.5 8 6 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<span class="ft-breadcrumb">Jothibasu / Projects</span>' +
      '<button class="ft-btn" title="View Options"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.3"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="9" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.3"/></svg></button>' +
      '<div style="position:relative;display:flex;align-items:center;">' +
        '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" style="position:absolute;left:8px;color:var(--text-tertiary);pointer-events:none;"><circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" stroke-width="1.4"/><path d="M10 10l3.5 3.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>' +
        '<input class="ft-search" style="padding-left:24px;" placeholder="Search" oninput="finderSearch(this.value)" id="finder-search">' +
      '</div>' +
    '</div>' +
    '<div class="filter-row" id="finder-filters">' +
      '<button class="filter-chip active" data-filter="All" onclick="filterProjects(this)">All</button>' +
      '<button class="filter-chip" data-filter="SaaS" onclick="filterProjects(this)">SaaS</button>' +
      '<button class="filter-chip" data-filter="Mobile" onclick="filterProjects(this)">Mobile</button>' +
      '<button class="filter-chip" data-filter="Labs" onclick="filterProjects(this)">Labs</button>' +
    '</div>' +
    '<div class="finder-content" id="finder-grid-container"><div class="project-grid" id="finder-grid"></div></div>' +
  '</div>';
}

function initFinder() {
  renderProjectGrid('All', '');
}

function getFolderSVG(hex, size) {
  var c = hex || '#62c5e8';
  var s = size || 44;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="' + s + '" height="' + s + '">' +
    '<path fill="' + c + '" d="M61.9,57.4H4.3c-1.1,0-2.1-0.9-2.1-2.1V13.4c0-1.1,0.9-2.1,2.1-2.1H33c0.8,0,1.5-0.4,1.8-1.1l1.7-3.4c0.4-0.7,1.1-1.1,1.8-1.1h23.5c1.1,0,2.1,0.9,2.1,2.1v47.5C64,56.4,63.1,57.4,61.9,57.4z"/>' +
    '<path fill="' + c + '" fill-opacity="0.82" d="M61,58.3H4.3c-1.1,0-2.1-0.9-2.1-2.1V14.3c0-1.1,0.9-2.1,2.1-2.1H33c0.8,0,1.5-0.4,1.8-1.1l1.7-3.4c0.4-0.7,1.1-1.1,1.8-1.1h23.5c1.1,0,2.1,0.9,2.1,2.1v46.6C64,56.9,62.7,58.3,61,58.3z"/>' +
    '<path fill="#ffffff" fill-opacity="0.22" d="M0,18.6l0,35.8c0,1.7,1.3,3,3,3h58c1.7,0,3-1.3,3-3v-31c0-1.7-1.3-3-3-3H31.8c-0.8,0-1.6-0.3-2.1-0.9l-3-3c-0.6-0.6-1.3-0.9-2.1-0.9H3C1.3,15.6,0,17,0,18.6z"/>' +
    '<path fill="' + c + '" d="M0,19.5l0,35.8c0,1.7,1.3,3,3,3h58c1.7,0,3-1.3,3-3v-31c0-1.7-1.3-3-3-3H31.8c-0.8,0-1.6-0.3-2.1-0.9l-3-3c-0.6-0.6-1.3-0.9-2.1-0.9H3C1.3,16.5,0,17.9,0,19.5z"/>' +
  '</svg>';
}

function renderProjectGrid(filter, search) {
  var grid = document.getElementById('finder-grid');
  if (!grid) return;
  var filtered = PROJECTS.filter(function (p) {
    var matchFilter = filter === 'All' || p.kind === filter;
    var matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.stack.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  grid.innerHTML = filtered.map(function (p) {
    var visited = visitedProjects.has(p.id) ? ' visited' : '';
    var featured = p.featured ? ' featured' : '';
    var featBadge = p.featured ? '<div class="featured-badge">★ Featured</div>' : '';
    return '<div class="project-card' + visited + featured + '" id="pc-' + p.id + '" onclick="selectProjectCard(this,\'' + p.id + '\')" ondblclick="openProjectDetail(PROJECTS.find(function(x){return x.id===\'' + p.id + '\'}))">' +
      featBadge +
      '<div class="pc-icon">' + getFolderSVG(p.color, 44) + '</div>' +
      '<div class="pc-name">' + p.name + '</div>' +
      '<div class="pc-stack">' + (p.year || '') + '</div>' +
    '</div>';
  }).join('');
}

function selectProjectCard(el, id) {
  document.querySelectorAll('.project-card').forEach(function (c) {
    c.classList.remove('selected');
  });
  el.classList.add('selected');
  visitedProjects.add(id);
  el.classList.add('visited');
}

function filterProjects(btn) {
  document.querySelectorAll('.filter-chip').forEach(function (c) {
    c.classList.remove('active');
  });
  btn.classList.add('active');
  var filter = btn.getAttribute('data-filter');
  var search = document.getElementById('finder-search');
  renderProjectGrid(filter, search ? search.value : '');
}

function finderSearch(q) {
  var activeFilter = document.querySelector('.filter-chip.active');
  var filter = activeFilter ? activeFilter.getAttribute('data-filter') : 'All';
  renderProjectGrid(filter, q);
}

function selectFSRow(el, section) {
  el.closest('.finder-sidebar').querySelectorAll('.fs-row').forEach(function (r) {
    r.classList.remove('selected');
  });
  el.classList.add('selected');

  var grid = document.getElementById('finder-grid');
  var filters = document.getElementById('finder-filters');
  var breadcrumb = document.querySelector('#win-finder .ft-breadcrumb');
  if (!grid) return;

  if (section === 'projects') {
    if (filters) filters.style.display = 'flex';
    if (breadcrumb) breadcrumb.textContent = 'Jothibasu / Projects';
    renderProjectGrid('All', '');
    return;
  }

  if (filters) filters.style.display = 'none';

  if (section === 'recents') {
    if (breadcrumb) breadcrumb.textContent = 'Jothibasu / Recents';
    var recents = PROJECTS.slice().sort(function (a, b) {
      return parseInt(b.year || 0, 10) - parseInt(a.year || 0, 10);
    }).slice(0, 6);
    grid.innerHTML = recents.map(function (p) {
      return '<div class="project-card' + (p.featured ? ' featured' : '') + '" id="pc-' + p.id + '" onclick="selectProjectCard(this,\'' + p.id + '\')" ondblclick="openProjectDetail(PROJECTS.find(function(x){return x.id===\'' + p.id + '\'}))">' +
        (p.featured ? '<div class="featured-badge">★ Featured</div>' : '') +
        '<div class="pc-icon">' + getFolderSVG(p.color, 44) + '</div>' +
        '<div class="pc-name">' + p.name + '</div>' +
        '<div class="pc-stack">' + (p.year || '') + '</div>' +
      '</div>';
    }).join('');
    return;
  }

  if (section === 'about') {
    if (breadcrumb) breadcrumb.textContent = 'Jothibasu / About Me';
    grid.innerHTML =
      '<div class="project-card" onclick="openOrFocusWindow(\'textedit\')">' +
        '<div class="pc-icon">' + getFolderSVG('#007AFF', 44) + '</div>' +
        '<div class="pc-name">Bio &amp; Skills</div>' +
        '<div class="pc-stack">TextEdit</div>' +
      '</div>' +
      '<div class="project-card" onclick="openOrFocusWindow(\'contact\')">' +
        '<div class="pc-icon">' + getFolderSVG('#FF2D55', 44) + '</div>' +
        '<div class="pc-name">Contact Me</div>' +
        '<div class="pc-stack">Mail</div>' +
      '</div>' +
      '<div class="project-card" onclick="openOrFocusWindow(\'safari\')">' +
        '<div class="pc-icon">' + getFolderSVG('#34C759', 44) + '</div>' +
        '<div class="pc-name">Live Portfolio</div>' +
        '<div class="pc-stack">Safari</div>' +
      '</div>';
    return;
  }

  if (section === 'downloads') {
    if (breadcrumb) breadcrumb.textContent = 'Jothibasu / Downloads';
    grid.innerHTML =
      '<a href="../../2019/docs/Jothibasu_New.pdf" download style="text-decoration:none;">' +
        '<div class="project-card">' +
          '<div class="pc-icon">' + getFolderSVG('#FF9F0A', 44) + '</div>' +
          '<div class="pc-name">Jothibasu_New.pdf</div>' +
          '<div class="pc-stack">Resume</div>' +
        '</div>' +
      '</a>' +
      '<a href="../../2019/docs/Jothibasu_New.pdf" download style="text-decoration:none;">' +
        '<div class="project-card">' +
          '<div class="pc-icon">' + getFolderSVG('#5856D6', 44) + '</div>' +
          '<div class="pc-name">Portfolio_Resume.pdf</div>' +
          '<div class="pc-stack">CV</div>' +
        '</div>' +
      '</a>';
    return;
  }

  if (section === 'macintosh-hd') {
    if (breadcrumb) breadcrumb.textContent = 'Macintosh HD';
    grid.innerHTML =
      '<div class="project-card" onclick="openOrFocusWindow(\'finder\')">' +
        '<div class="pc-icon">' + getFolderSVG('#007AFF', 44) + '</div>' +
        '<div class="pc-name">Applications</div>' +
        '<div class="pc-stack">5 items</div>' +
      '</div>' +
      '<div class="project-card" onclick="document.querySelector(\'.fs-row:nth-child(4)\').click()">' +
        '<div class="pc-icon">' + getFolderSVG('#34C759', 44) + '</div>' +
        '<div class="pc-name">Projects</div>' +
        '<div class="pc-stack">' + PROJECTS.length + ' items</div>' +
      '</div>' +
      '<div class="project-card" onclick="openOrFocusWindow(\'textedit\')">' +
        '<div class="pc-icon">' + getFolderSVG('#FF9F0A', 44) + '</div>' +
        '<div class="pc-name">Users / jothibasu</div>' +
        '<div class="pc-stack">Home</div>' +
      '</div>';
    return;
  }

  if (section === 'network') {
    if (breadcrumb) breadcrumb.textContent = 'Network';
    grid.innerHTML =
      '<a href="https://github.com/jothibasuofficial" target="_blank" style="text-decoration:none;">' +
        '<div class="project-card">' +
          '<div class="pc-icon">' + getFolderSVG('#5856D6', 44) + '</div>' +
          '<div class="pc-name">GitHub</div>' +
          '<div class="pc-stack">Remote</div>' +
        '</div>' +
      '</a>' +
      '<a href="https://linkedin.com/in/jothibasuofficial" target="_blank" style="text-decoration:none;">' +
        '<div class="project-card">' +
          '<div class="pc-icon">' + getFolderSVG('#007AFF', 44) + '</div>' +
          '<div class="pc-name">LinkedIn</div>' +
          '<div class="pc-stack">Profile</div>' +
        '</div>' +
      '</a>' +
      '<div class="project-card" onclick="openOrFocusWindow(\'safari\')">' +
        '<div class="pc-icon">' + getFolderSVG('#34C759', 44) + '</div>' +
        '<div class="pc-name">jothibasuofficial.github.io</div>' +
        '<div class="pc-stack">Web</div>' +
      '</div>';
    return;
  }

  if (section && section.indexOf('tag-') === 0) {
    var tagColorMap = {
      'tag-blue':   { label: 'Blue',   colors: ['#007AFF', '#64D2FF'] },
      'tag-green':  { label: 'Green',  colors: ['#32D74B', '#34C759'] },
      'tag-orange': { label: 'Orange', colors: ['#FF9F0A', '#FF9500'] },
      'tag-purple': { label: 'Purple', colors: ['#5856D6', '#BF5AF2'] },
      'tag-pink':   { label: 'Pink',   colors: ['#FF2D55'] },
      'tag-yellow': { label: 'Yellow', colors: ['#FFD60A'] }
    };
    var tagInfo = tagColorMap[section];
    if (tagInfo) {
      if (breadcrumb) breadcrumb.textContent = 'Tags / ' + tagInfo.label;
      var matched = PROJECTS.filter(function (p) {
        return tagInfo.colors.indexOf(p.color) !== -1;
      });
      grid.innerHTML = matched.map(function (p) {
        return '<div class="project-card' + (p.featured ? ' featured' : '') + '" id="pc-' + p.id + '" onclick="selectProjectCard(this,\'' + p.id + '\')" ondblclick="openProjectDetail(PROJECTS.find(function(x){return x.id===\'' + p.id + '\'}))">' +
          (p.featured ? '<div class="featured-badge">★ Featured</div>' : '') +
          '<div class="pc-icon">' + getFolderSVG(p.color, 44) + '</div>' +
          '<div class="pc-name">' + p.name + '</div>' +
          '<div class="pc-stack">' + (p.year || '') + '</div>' +
        '</div>';
      }).join('');
    }
  }
}

function openProjectDetail(p) {
  if (!p) return;
  visitedProjects.add(p.id);
  var card = document.getElementById('pc-' + p.id);
  if (card) card.classList.add('visited');

  var modalIcon = document.getElementById('modal-icon');
  var modalTitle = document.getElementById('modal-title');
  var modalKind = document.getElementById('modal-kind');
  var modalStack = document.getElementById('modal-stack-chips');
  var modalDesc = document.getElementById('modal-desc');
  var modalMetrics = document.getElementById('modal-metrics');
  var modalActions = document.getElementById('modal-actions');

  var modalWinTitle = document.getElementById('modal-win-title');
  if (modalWinTitle) modalWinTitle.textContent = p.name + ' — Quick Look';
  if (modalIcon) modalIcon.innerHTML = getFolderSVG(p.color, 52);
  if (modalTitle) modalTitle.textContent = p.name;
  if (modalKind) modalKind.textContent = p.category || (p.kind + ' Project');
  if (modalStack) {
    modalStack.innerHTML = p.stack.split('/').map(function (s) {
      return '<span class="stack-chip">' + s.trim() + '</span>';
    }).join('');
  }
  if (modalDesc) {
    var imgHtml = p.image ? '<img src="' + p.image + '" alt="' + p.name + '" class="modal-preview-img" onerror="this.style.display=\'none\'">' : '';
    modalDesc.innerHTML = imgHtml + '<div>' + p.desc + '</div>';
  }
  if (modalMetrics) modalMetrics.innerHTML = '<strong>📊 Metrics:</strong> ' + p.metrics;
  if (modalActions) {
    var ghUrl = p.github || 'https://github.com/jothibasuofficial';
    var liveUrl = p.liveUrl || 'https://jothibasuofficial.github.io';
    modalActions.innerHTML =
      '<a href="' + liveUrl + '" target="_blank" style="text-decoration:none;"><button class="btn-primary">View Live</button></a>' +
      '<a href="' + ghUrl + '" target="_blank" style="text-decoration:none;"><button class="btn-secondary">GitHub</button></a>';
  }

  var modal = document.getElementById('project-modal');
  if (modal) modal.classList.add('open');
}

function closeProjectModal() {
  var modal = document.getElementById('project-modal');
  if (modal) modal.classList.remove('open');
}
