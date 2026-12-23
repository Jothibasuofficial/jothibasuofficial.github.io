/** Engineering highlights. */
JB.module('caseArt.parts.CaseSectionsHighlights', (JB) => {
  const { $$, now, $, reduce } = JB.require('caseArt.parts.CaseSectionsKit');

  /* ----- engineering ----- */
  function tile() { var v = $$('.ex-i', now.st.ex).filter(function (l) { return !l.hidden; }); $$('.ex-i', now.st.ex).forEach(function (l) { l.classList.toggle('wide', v.length % 2 === 1 && l === v[0]); }); }

  function play(li) {
    if (reduce.matches || li.dataset.busy) return; li.dataset.busy = 1;
    var g = $('.eg', li); g.classList.remove('play'); void g.getBoundingClientRect(); g.classList.add('play');
    Promise.all(g.getAnimations({ subtree: true }).map(function (a) { return a.finished; })).catch(function () {}).then(function () { setTimeout(function () { delete li.dataset.busy; if (li.isConnected && li.matches(':hover') && matchMedia('(hover: hover)').matches) play(li); }, 900); });
  }

  function track(el) { el.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var b = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - b.left) + 'px'); el.style.setProperty('--my', (e.clientY - b.top) + 'px'); }); }

  return { tile, play, track };
});
