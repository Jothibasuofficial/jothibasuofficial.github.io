/* Playgrounds catalogue: search + topic filter.
 * Cards are static HTML in index.html (so they are crawlable and work without JS).
 * To add a playground, copy a <li class="card"> there and add it to the JSON-LD list in <head>. */
(function () {
  var grid = document.getElementById('grid');
  var cards = Array.prototype.slice.call(grid.children);
  var q = document.getElementById('q');
  var count = document.getElementById('count');
  var empty = document.getElementById('empty');
  var chips = Array.prototype.slice.call(document.querySelectorAll('#filters .chip'));
  var state = { f: 'all', q: '' };

  function apply() {
    var terms = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (state.f === 'all' || c.getAttribute('data-cat') === state.f) &&
        terms.every(function (t) { return c.getAttribute('data-kw').indexOf(t) !== -1; });
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
    count.textContent = shown + (shown === 1 ? ' playground' : ' playgrounds') + (state.f !== 'all' ? ' in ' + state.f : '') + (state.q ? ' matching “' + state.q.trim() + '”' : '');
  }

  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      state.f = b.getAttribute('data-f');
      chips.forEach(function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on); });
      apply();
    });
  });
  q.addEventListener('input', function () { state.q = q.value; apply(); });
  document.getElementById('reset').addEventListener('click', function () { q.value = ''; state.q = ''; chips[0].click(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== q && !e.metaKey && !e.ctrlKey) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.blur(); }
  });
  cards.forEach(function (c, i) { c.style.animationDelay = (60 + i * 45) + 'ms'; });
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
  apply();
})();
