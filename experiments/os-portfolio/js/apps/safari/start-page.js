/* Safari: start page, search and pages that open outside. */
function safariStart() {
  var fav = [
    { n: 'Smart Audit', k: 'smartaudit.co', img: '2019/img/experience/smart-audit-new.png' },
    { n: 'Compliance Box', k: 'compliancebox.co', img: 'assets/images/brands/compliance-box.png' },
    { n: 'Glukoin', k: 'glukoin.com', img: 'assets/images/brands/glukoin.png' },
    { n: 'Strakin', k: 'strakin.com', img: '2019/img/experience/strakin.png' },
    { n: 'Portfolio', k: 'jothibasuofficial.github.io', c: '#30B94D', t: '🏠' },
    { n: 'Playgrounds', k: 'jothibasuofficial.github.io/experiments', c: '#FF9F0A', t: '🧪' },
    { n: 'GitHub', k: 'github.com/jothibasuofficial', img: 'assets/images/brands/github.svg' },
    { n: 'GitHub (SA)', k: 'github.com/jothibasu-smartaudit', img: 'assets/images/brands/github.svg' },
    { n: 'LinkedIn', k: 'linkedin.com/in/jothibasuofficial', img: 'assets/images/brands/linkedin.svg' },
    { n: 'Medium', k: 'medium.com/@jothibasuofficial', img: 'assets/images/brands/medium.svg' }
  ];
  return '<div class="sf-start"><h1>Start Page</h1>' +
    '<h2>Favorites</h2><div class="sf-fav">' + fav.map(function (f) {
      return '<button onclick="safariGo(\'' + f.k + '\')">' + (f.img ? '<span class="logo"><img src="' + ROOT + f.img + '" alt="" loading="lazy"></span>' : '<span style="background:' + f.c + '">' + f.t + '</span>') + '<i>' + f.n + '</i></button>';
    }).join('') + '</div>' +
    '<h2>Reading List</h2><div class="sf-read">' + ARTICLES.map(function (a) {
      return '<a href="' + a.url + '" target="_blank" rel="noopener"><span class="sf-read-img"><img src="' + a.cover + '" alt="" loading="lazy"></span><b>' + esc(a.title) + '</b><i>' + esc(a.source) + '</i></a>';
    }).join('') + '</div>' +
    '<h2>Playgrounds</h2><div class="sf-labs">' + LABS.map(function (l) {
      return '<button onclick="safariGo(\'jothibasuofficial.github.io/' + l.path.replace('/index.html', '') + '\')"><span class="sf-folder">' + labFolder(l) + '</span><div><b>' + esc(l.name) + '</b><i>' + esc(l.topic) + '</i></div></button>';
    }).join('') + '</div></div>';
}

function safariExternal(r) {
  var s = r.site;
  return '<div class="sf-ext">' +
    (s.img ? '<div class="sf-ext-shot"><div class="shot-bar"><i></i><i></i><i></i></div><img loading="lazy" decoding="async" src="' + s.img + '" alt="' + esc(s.title) + ' preview"></div>' : '<div class="sf-ext-ico">' + sym('globe', 44) + '</div>') +
    '<h2>' + esc(s.title) + '</h2><div class="sf-ext-url">' + esc(r.key) + '</div><p>' + esc(s.desc || '') + '</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + s.ext + '" target="_blank" rel="noopener">Open in New Tab ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="safariBack()">Go Back</button></div>' +
    '<small>This website doesn’t allow being embedded, so it opens in your browser instead.</small></div>';
}

function safariSearch(r) {
  var url = 'https://duckduckgo.com/?q=' + encodeURIComponent(r.q);
  return '<div class="sf-ext"><div class="sf-ext-ico">' + sym('search', 44) + '</div><h2>Search for “' + esc(r.q) + '”</h2><p>Search the web, or look it up in the portfolio with Spotlight.</p>' +
    '<div class="row"><a class="btn btn-primary" href="' + url + '" target="_blank" rel="noopener">Search the Web ' + sym('arrowUpRight', 13) + '</a><button class="btn" onclick="openSpotlight();document.getElementById(\'spotlight-input\').value=\'' + esc(r.q).replace(/'/g, '') + '\';spotlightSearch(\'' + esc(r.q).replace(/'/g, '') + '\')">Search Portfolio</button></div></div>';
}
