// ===== FINDER APP CONTROLLER =====
var visitedProjects = new Set();

function getFinderContent() {
  return '<div class="finder-sidebar" id="finder-sidebar">' +
    '<div class="fs-section-title">Favorites</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="4" r="2.5" stroke="currentColor" stroke-width="1.3"/><path d="M2 12c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" stroke-width="1.3" fill="none"/></svg> Recents</div>' +
    '<div class="fs-row selected" onclick="selectFSRow(this)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="5" r="2.5" stroke="currentColor" stroke-width="1.3"/><path d="M1 13c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" stroke-width="1.3" fill="none"/></svg> About Me</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="1" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="1" y="8" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="8" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/></svg> Projects</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1v8M4 6l3 3 3-3M2 11h10" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg> Downloads</div>' +
    '<div class="fs-section-title">Locations</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="4" width="12" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M4 4V3a3 3 0 016 0v1" stroke="currentColor" stroke-width="1.3"/></svg> Macintosh HD</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.3"/><ellipse cx="7" cy="7" rx="2.5" ry="5.5" stroke="currentColor" stroke-width="1"/><line x1="1.5" y1="7" x2="12.5" y2="7" stroke="currentColor" stroke-width="1"/></svg> Network</div>' +
    '<div class="fs-section-title">Tags</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><div class="fs-tag-dot" style="background:#FF3B30"></div> Red</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><div class="fs-tag-dot" style="background:#007AFF"></div> Blue</div>' +
    '<div class="fs-row" onclick="selectFSRow(this)"><div class="fs-tag-dot" style="background:#34C759"></div> Green</div>' +
  '</div>' +
  '<div class="finder-main">' +
    '<div class="finder-toolbar">' +
      '<button class="ft-btn" disabled title="Back"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 12L6 8l4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' +
      '<button class="ft-btn" disabled title="Forward"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 12l4-4-4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' +
      '<span class="ft-breadcrumb">Jothibasu / Projects</span>' +
      '<button class="ft-btn" title="Grid"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="1" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="1" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="1" y="9" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="9" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.3"/></svg></button>' +
      '<input class="ft-search" placeholder="🔍 Search" oninput="finderSearch(this.value)" id="finder-search">' +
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
      '<div class="pc-icon">' + p.icon + '</div>' +
      '<div class="pc-name">' + p.name + '</div>' +
      '<div class="pc-stack">' + p.stack + '</div>' +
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

function selectFSRow(el) {
  el.closest('.finder-sidebar').querySelectorAll('.fs-row').forEach(function (r) {
    r.classList.remove('selected');
  });
  el.classList.add('selected');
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

  if (modalIcon) modalIcon.textContent = p.icon;
  if (modalTitle) modalTitle.textContent = p.name;
  if (modalKind) modalKind.textContent = p.kind + ' Project';
  if (modalStack) {
    modalStack.innerHTML = p.stack.split('/').map(function (s) {
      return '<span class="stack-chip">' + s.trim() + '</span>';
    }).join('');
  }
  if (modalDesc) modalDesc.textContent = p.desc;
  if (modalMetrics) modalMetrics.innerHTML = '<strong>📊 Metrics:</strong> ' + p.metrics;
  if (modalActions) {
    modalActions.innerHTML =
      '<button class="btn-primary" onclick="showNotification(\'🚀\',\'Safari\',\'Opening ' + p.name + '…\',\'Loading project site\')">View Live</button>' +
      '<button class="btn-secondary" onclick="showNotification(\'💻\',\'GitHub\',\'Opening Repository\',\'github.com/jothibasuofficial\')">GitHub</button>';
  }

  var modal = document.getElementById('project-modal');
  if (modal) modal.classList.add('open');
}

function closeProjectModal() {
  var modal = document.getElementById('project-modal');
  if (modal) modal.classList.remove('open');
}
