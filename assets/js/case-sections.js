/* Case study: Capabilities explorer + Engineering highlights.
   caps(p, esc) and eng(p, esc, tech) return markup; mount(scroller) wires them up after it is in the page. */
var CaseSections = (function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 700px)');
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var st = null, seen = null;

  // dark ink on light brand colours, white on the rest
  function ink(hex) { var n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) > 150 ? '#11111c' : '#fff'; }

  function caps(p, esc) {
    return '<div class="cs-find"><i class="fa-solid fa-magnifying-glass"></i><input id="cs-q" type="search" placeholder="Find within this case study…" aria-label="Find within this case study" autocomplete="off"><span class="cs-cnt" id="cs-cnt" role="status"><kbd>/</kbd></span></div>' +
      '<div class="cx ' + (p.features.length > 6 ? 'many' : 'few') + '" id="cs-capgrid" style="--pc:' + p.color + ';--pk:' + ink(p.color) + '"><div class="cx-nav"><div class="cx-ind still" aria-hidden="true"><b></b></div><ul class="cx-list">' +
      p.features.map(function (f, i) { return '<li class="cs-cap" data-art="' + esc(f[2] || '') + '"><button type="button" class="cx-row" aria-expanded="' + !i + '" aria-controls="cx-stage"><span class="cx-ic"><i class="fa-solid ' + CapArt.icon(f[2]) + '"></i></span><span class="cx-tx"><span class="t">' + esc(f[0]) + '</span><span class="d">' + esc(f[1]) + '</span></span></button></li>'; }).join('') +
      '</ul></div><div class="cx-stage" id="cx-stage"><div class="cx-art"></div><p class="cx-cap" aria-hidden="true"></p><div class="cx-ctl"><button type="button" class="rp" aria-label="Replay the drawing" title="Replay"><i class="fa-solid fa-rotate-left"></i></button><button type="button" class="pp" aria-label="Pause the tour" title="Pause"><i class="fa-solid fa-pause"></i></button></div></div></div>' +
      '<p class="cs-none" id="cs-none" hidden>No capability matches that search.</p>';
  }
  function eng(p, esc, tech) {
    return '<ul class="ex" id="cs-enggrid">' + p.engineering.map(function (s) {
      var chips = tech.find(s).map(function (n) { return '<button type="button" data-tech="' + esc(n) + '" aria-label="Projects using ' + esc(n) + '" title="' + esc(n) + '">' + tech.icon(n) + '</button>'; }).join('');
      return '<li class="ex-i"><div class="ex-top">' + EngArt.glyph(s) + (chips ? '<div class="ex-t">' + chips + '</div>' : '') + '</div><p class="t">' + esc(s) + '</p></li>';
    }).join('') + '</ul>';
  }

  /* ----- capabilities ----- */
  function rows() { return $$('.cs-cap', st.cx).filter(function (r) { return !r.hidden; }); }
  function indicator(jump) {
    if (!st.cur) return; var b = $('.cx-row', st.cur), ind = st.ind, list = $('.cx-list', st.cx);
    ind.classList.toggle('still', !!jump);
    ind.style.height = b.offsetHeight + 'px'; ind.style.transform = 'translateY(' + (list.offsetTop + st.cur.offsetTop + b.offsetTop - (b.offsetParent === st.cur ? 0 : st.cur.offsetTop)) + 'px)';
    if (jump) requestAnimationFrame(function () { requestAnimationFrame(function () { ind.classList.remove('still'); }); });
  }
  function clock() { var b = $('b', st.ind); b.classList.remove('run'); void b.offsetWidth; if (st.auto) b.classList.add('run'); }
  function paint() {
    var box = $('.cx-art', st.cx), old = $('svg:not(.out)', box), d = $('.d', st.cur), cap = $('.cx-cap', st.cx);
    $$('svg.out', box).forEach(function (n) { n.remove(); });
    if (old) { if (reduce.matches) old.remove(); else { old.classList.remove('play'); old.classList.add('out'); setTimeout(function () { old.remove(); }, 230); } }
    box.insertAdjacentHTML('beforeend', CapArt.scene(st.cur.dataset.art));
    var svg = box.lastElementChild;
    if (st.live) svg.classList.add('play'); else { svg.style.opacity = 0; st.wait = svg; }
    cap.innerHTML = d.innerHTML; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
  }
  function show(row, jump) {
    if (!row || row === st.cur) return;
    st.cur = row;
    $$('.cx-row', st.cx).forEach(function (b) { b.setAttribute('aria-expanded', b.parentNode === row); });
    if (phone.matches) row.appendChild(st.stage);
    paint(); indicator(jump); clock();
  }
  function auto(on) {
    st.auto = on && !reduce.matches && !phone.matches; st.cx.classList.toggle('auto', st.auto);
    var b = $('.pp', st.cx); b.innerHTML = '<i class="fa-solid fa-' + (st.auto ? 'pause' : 'play') + '"></i>'; b.title = st.auto ? 'Pause' : 'Play'; b.setAttribute('aria-label', st.auto ? 'Pause the tour' : 'Play the tour');
    clock();
  }
  function next(step) { var r = rows(), i = r.indexOf(st.cur); show(r[(i + step + r.length) % r.length]); }
  function layout() {
    if (!st) return;
    if (phone.matches) { if (st.cur && st.stage.parentNode !== st.cur) st.cur.appendChild(st.stage); if (st.auto) auto(false); } else if (st.stage.parentNode !== st.cx) st.cx.appendChild(st.stage);
    indicator(true);
  }

  /* ----- engineering ----- */
  function tile() { var v = $$('.ex-i', st.ex).filter(function (l) { return !l.hidden; }); $$('.ex-i', st.ex).forEach(function (l) { l.classList.toggle('wide', v.length % 2 === 1 && l === v[0]); }); }
  function play(li) {
    if (reduce.matches || li.dataset.busy) return; li.dataset.busy = 1;
    var g = $('.eg', li); g.classList.remove('play'); void g.getBoundingClientRect(); g.classList.add('play');
    Promise.all(g.getAnimations({ subtree: true }).map(function (a) { return a.finished; })).catch(function () {}).then(function () { setTimeout(function () { delete li.dataset.busy; if (li.isConnected && li.matches(':hover') && matchMedia('(hover: hover)').matches) play(li); }, 900); });
  }
  function track(el) { el.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var b = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - b.left) + 'px'); el.style.setProperty('--my', (e.clientY - b.top) + 'px'); }); }

  /* ----- find ----- */
  function mark(el, q) { var t = el.dataset.raw || (el.dataset.raw = el.textContent), x = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }; el.innerHTML = q ? t.split(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig')).map(function (s, i) { return i % 2 ? '<mark>' + x(s) + '</mark>' : x(s); }).join('') : x(t); }
  function filter(sel, root, q) { var n = 0; $$(sel, root).forEach(function (r) { var tx = $$('.t,.d', r).filter(function (x) { return !x.closest('.cx-stage'); }), ok = !q || tx.some(function (x) { return (x.dataset.raw || x.textContent).toLowerCase().indexOf(q.toLowerCase()) > -1; }); r.hidden = !ok; if (ok) n++; tx.forEach(function (x) { mark(x, ok ? q : ''); }); }); return n; }
  function find(q) {
    if (q && st.auto) auto(false);
    var a = filter('.cs-cap', st.cx, q), b = filter('.ex-i', st.ex, q);
    st.cx.hidden = !a; $('#cs-none').hidden = !!a; $('#cs-eng').hidden = !b; tile();
    $('#cs-cnt').innerHTML = q ? (a + b) + (a + b === 1 ? ' match' : ' matches') : '<kbd>/</kbd>';
    if (a) { if (st.cur.hidden) show(rows()[0], true); else { $('.cx-cap', st.cx).innerHTML = $('.d', st.cur).innerHTML; indicator(true); } }
  }

  function unmount() { if (seen) seen.disconnect(); if (st) { if (st.ro) st.ro.disconnect(); phone.removeEventListener('change', layout); } st = seen = null; }
  function mount(root) {
    unmount();
    var cx = $('#cs-capgrid'), ex = $('#cs-enggrid'); if (!cx || !ex) return;
    st = { cx: cx, ex: ex, stage: $('.cx-stage', cx), ind: $('.cx-ind', cx), cur: null, live: false, auto: false };
    tile(); show($('.cs-cap', cx), true); auto(true);
    seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.target.classList.contains('ex-i')) { if (e.isIntersecting && !e.target.classList.contains('in')) { var li = e.target, i = $$('.ex-i', ex).indexOf(li) % 2; li.classList.add('in'); setTimeout(function () { play(li); }, 120 + i * 140); } return; }
        st.live = e.isIntersecting; cx.classList.toggle('live', st.live);
        if (st.live && st.wait) { st.wait.style.opacity = ''; if (st.wait.isConnected) st.wait.classList.add('play'); st.wait = null; }
      });
    }, { root: root, threshold: .35 });
    seen.observe(st.stage); $$('.ex-i', ex).forEach(function (l) { seen.observe(l); });
    st.ro = new ResizeObserver(layout); st.ro.observe($('.cx-list', cx));
    phone.addEventListener('change', layout);

    $('b', st.ind).addEventListener('animationend', function () { if (st && st.auto) next(1); });
    cx.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') cx.classList.add('hold'); });
    cx.addEventListener('pointerleave', function () { cx.classList.remove('hold'); });
    cx.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.rp')) { paint(); clock(); return; }
      if (t.closest('.pp')) { cx.classList.remove('hold'); auto(!st.auto); return; }
      var b = t.closest('.cx-row'); if (!b) return;
      if (st.auto) auto(false);
      if (b.parentNode === st.cur) { paint(); return; }
      var y = b.getBoundingClientRect().top; show(b.parentNode);
      if (phone.matches) root.scrollTo({ top: root.scrollTop + b.getBoundingClientRect().top - y, behavior: 'instant' }); // keep the tapped row under the finger
    });
    cx.addEventListener('keydown', function (e) {
      if (!e.target.classList.contains('cx-row')) return; var r = rows(), i = r.indexOf(e.target.parentNode), k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: r.length - 1 }[e.key];
      if (k === undefined) return; e.preventDefault(); auto(false); var n = r[(k + r.length) % r.length]; show(n); $('.cx-row', n).focus();
    });
    $$('.ex-i', ex).forEach(function (l) { l.addEventListener('pointerenter', function () { if (l.classList.contains('in')) play(l); }); l.addEventListener('click', function () { play(l); }); });
    track(ex); track(st.stage);
  }
  return { caps: caps, eng: eng, mount: mount, unmount: unmount, find: find };
})();
