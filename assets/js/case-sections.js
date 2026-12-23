/* Case study: Capabilities explorer + Engineering highlights.
   caps(p, esc) and eng(p, esc, tech) return markup; mount(scroller) wires them up after it is in the page. */
JB.module('caseArt.CaseSections', (JB) => {
  const { $$, now, $, phone } = JB.require('caseArt.parts.CaseSectionsKit');
  const { rows, indicator, show, auto, layout, clock, paint, next } = JB.require('caseArt.parts.CaseSectionsCapabilities');
  const { tile, play, track } = JB.require('caseArt.parts.CaseSectionsHighlights');
  const { filter } = JB.require('caseArt.parts.CaseSectionsFind');
  const { caps, eng } = JB.require('caseArt.parts.CaseSectionsMarkup');

  function find(q) {
    if (q && now.st.auto) auto(false);
    var a = filter('.cs-cap', now.st.cx, q), b = filter('.ex-i', now.st.ex, q);
    now.st.cx.hidden = !a; $('#cs-none').hidden = !!a; $('#cs-eng').hidden = !b; tile();
    $('#cs-cnt').innerHTML = q ? (a + b) + (a + b === 1 ? ' match' : ' matches') : '<kbd>/</kbd>';
    if (a) { if (now.st.cur.hidden) show(rows()[0], true); else { $('.cx-cap', now.st.cx).innerHTML = $('.d', now.st.cur).innerHTML; indicator(true); } }
  }

  function unmount() { if (now.seen) now.seen.disconnect(); if (now.st) { if (now.st.ro) now.st.ro.disconnect(); phone.removeEventListener('change', layout); } now.st = now.seen = null; }

  function mount(root) {
    unmount();
    var cx = $('#cs-capgrid'), ex = $('#cs-enggrid'); if (!cx || !ex) return;
    now.st = { cx: cx, ex: ex, stage: $('.cx-stage', cx), ind: $('.cx-ind', cx), cur: null, live: false, auto: false };
    tile(); show($('.cs-cap', cx), true); auto(true);
    now.seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.target.classList.contains('ex-i')) { if (e.isIntersecting && !e.target.classList.contains('in')) { var li = e.target, i = $$('.ex-i', ex).indexOf(li) % 2; li.classList.add('in'); setTimeout(function () { play(li); }, 120 + i * 140); } return; }
        now.st.live = e.isIntersecting; cx.classList.toggle('live', now.st.live);
        if (now.st.live && now.st.wait) { now.st.wait.style.opacity = ''; if (now.st.wait.isConnected) now.st.wait.classList.add('play'); now.st.wait = null; }
      });
    }, { root: root, threshold: .35 });
    now.seen.observe(now.st.stage); $$('.ex-i', ex).forEach(function (l) { now.seen.observe(l); });
    now.st.ro = new ResizeObserver(layout); now.st.ro.observe($('.cx-list', cx));
    phone.addEventListener('change', layout);

    $('b', now.st.ind).addEventListener('animationend', function () { if (now.st && now.st.auto) next(1); });
    cx.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') cx.classList.add('hold'); });
    cx.addEventListener('pointerleave', function () { cx.classList.remove('hold'); });
    cx.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.rp')) { paint(); clock(); return; }
      if (t.closest('.pp')) { cx.classList.remove('hold'); auto(!now.st.auto); return; }
      var b = t.closest('.cx-row'); if (!b) return;
      if (now.st.auto) auto(false);
      if (b.parentNode === now.st.cur) { paint(); return; }
      var y = b.getBoundingClientRect().top; show(b.parentNode);
      if (phone.matches) root.scrollTo({ top: root.scrollTop + b.getBoundingClientRect().top - y, behavior: 'instant' }); // keep the tapped row under the finger
    });
    cx.addEventListener('keydown', function (e) {
      if (!e.target.classList.contains('cx-row')) return; var r = rows(), i = r.indexOf(e.target.parentNode), k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: r.length - 1 }[e.key];
      if (k === undefined) return; e.preventDefault(); auto(false); var n = r[(k + r.length) % r.length]; show(n); $('.cx-row', n).focus();
    });
    $$('.ex-i', ex).forEach(function (l) { l.addEventListener('pointerenter', function () { if (l.classList.contains('in')) play(l); }); l.addEventListener('click', function () { play(l); }); });
    track(ex); track(now.st.stage);
  }
  return { caps: caps, eng: eng, mount: mount, unmount: unmount, find: find };
});
window.CaseSections = JB.require('caseArt.CaseSections');
