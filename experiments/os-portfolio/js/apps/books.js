// ===== BOOKS (Writing) =====
var booksState = { view: 'home', article: null };
var BOOK_TINTS = ['#FF9500', '#5E5CE6', '#30B94D', '#FF375F', '#0A84FF'];

function getBooksContent() {
  var row = function (id, label, s, count) { return '<button class="bk-row" data-view="' + id + '" onclick="booksGo(\'' + id + '\')">' + sym(s, 16) + '<span>' + label + '</span>' + (count ? '<em>' + count + '</em>' : '') + '</button>'; };
  return '<div class="bk-side">' +
      '<div class="bk-side-top win-drag"></div>' +
      row('home', 'Reading Now', 'book') + row('writing', 'Writing', 'compose', ARTICLES.length) + row('archive', 'Archive', 'clock', ARCHIVE.length) +
      '<div class="bk-group">Elsewhere</div>' +
      '<a class="bk-row" href="' + PERSON.links.medium + '" target="_blank" rel="noopener">' + sym('globe', 16) + '<span>Medium</span></a>' +
      '<a class="bk-row" href="' + PERSON.links.linkedin + '" target="_blank" rel="noopener">' + sym('link', 16) + '<span>LinkedIn</span></a>' +
    '</div>' +
    '<div class="bk-main"><div class="bk-bar win-drag"><button class="tb-btn" id="bk-back" data-nodrag aria-label="Back" onclick="booksGo(\'writing\')" style="visibility:hidden">' + sym('chevL') + '</button><div class="bk-bar-title" id="bk-title">Reading Now</div><div class="bk-bar-sp"></div></div>' +
    '<div class="bk-page" id="bk-page"></div></div>';
}

function initBooks(el, opts) { booksGo('home'); booksOpen(opts || {}); }
function booksOpen(o) { if (o && o.article) booksDetail(o.article); }

function booksGo(view) {
  booksState.view = view;
  document.querySelectorAll('.bk-side .bk-row[data-view]').forEach(function (r) { r.classList.toggle('selected', r.getAttribute('data-view') === view); });
  var page = document.getElementById('bk-page'), title = document.getElementById('bk-title'), back = document.getElementById('bk-back');
  if (!page) return;
  if (back) back.style.visibility = 'hidden';
  if (view === 'home') {
    title.textContent = 'Reading Now';
    var a = ARTICLES[0];
    page.innerHTML = '<div class="fade-in">' +
      '<section class="bk-hero" style="--t:' + BOOK_TINTS[0] + '"><div class="bk-hero-cover" onclick="booksDetail(\'' + a.id + '\')">' + booksCover(a, 0) + '</div>' +
        '<div class="bk-hero-txt"><div class="kicker">Featured · ' + esc(a.topic) + '</div><h2>' + esc(a.title) + '</h2><p>' + esc(a.desc) + '</p>' +
        '<div class="row"><a class="btn btn-primary" href="' + a.url + '" target="_blank" rel="noopener">Read now ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="booksDetail(\'' + a.id + '\')">Details</button></div></div></section>' +
      '<h3 class="bk-h">Latest writing</h3><div class="bk-shelf">' + ARTICLES.map(booksBook).join('') + '</div>' +
      '<h3 class="bk-h">From the archive</h3><div class="bk-archive">' + ARCHIVE.map(booksArchiveRow).join('') + '</div></div>';
  } else if (view === 'writing') {
    title.textContent = 'Writing';
    page.innerHTML = '<div class="bk-shelf grid fade-in">' + ARTICLES.map(booksBook).join('') + '</div>';
  } else if (view === 'archive') {
    title.textContent = 'Archive';
    page.innerHTML = '<div class="bk-archive fade-in">' + ARCHIVE.map(booksArchiveRow).join('') + '</div>';
  }
  page.scrollTop = 0;
}

function booksCover(a, i) {
  var tint = BOOK_TINTS[i % BOOK_TINTS.length];
  return '<div class="book" style="--t:' + tint + '"><div class="book-art">' + (a.cover ? '<img src="' + a.cover + '" alt="" loading="lazy" draggable="false" onerror="this.remove()">' : '') + '</div><div class="book-spine"></div><div class="book-shade"></div><div class="book-label"><span>' + esc(a.topic) + '</span></div></div>';
}

function booksBook(a, i) {
  return '<button class="bk-book" onclick="booksDetail(\'' + a.id + '\')">' + booksCover(a, i) + '<b>' + esc(a.title) + '</b><i>' + esc(a.source) + '</i></button>';
}

function booksArchiveRow(a) {
  return '<a class="bk-arow" href="' + a.url + '" target="_blank" rel="noopener"><span class="bk-athumb">' + (a.cover ? '<img src="' + a.cover + '" alt="" loading="lazy" onerror="this.remove()">' : sym('doc', 18)) + '</span><b>' + esc(a.title) + '</b>' + sym('arrowUpRight', 14) + '</a>';
}

function booksDetail(id) {
  var i = ARTICLES.findIndex(function (x) { return x.id === id; });
  if (i < 0) return;
  var a = ARTICLES[i];
  var page = document.getElementById('bk-page'), title = document.getElementById('bk-title'), back = document.getElementById('bk-back');
  if (!page) return;
  title.textContent = a.topic;
  if (back) back.style.visibility = 'visible';
  document.querySelectorAll('.bk-side .bk-row[data-view]').forEach(function (r) { r.classList.toggle('selected', r.getAttribute('data-view') === 'writing'); });
  page.innerHTML = '<div class="bk-detail fade-in"><div class="bk-detail-cover">' + booksCover(a, i) + '</div><div class="bk-detail-txt"><div class="kicker">' + esc(a.topic) + ' · ' + esc(a.source) + '</div><h2>' + esc(a.title) + '</h2><p>' + esc(a.desc) + '</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + a.url + '" target="_blank" rel="noopener">Read article ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="copyText(\'' + a.url + '\',\'Link copied\')">' + sym('link', 13) + ' Copy link</button></div></div></div>';
  page.scrollTop = 0;
}
