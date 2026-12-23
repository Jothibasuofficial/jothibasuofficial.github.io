/** The capabilities explorer: its list, stage and tour. */
JB.module('caseArt.parts.CaseSectionsCapabilities', (JB) => {
  const CapArt = JB.require('caseArt.CapArt');
  const { $$, now, $, reduce, phone } = JB.require('caseArt.parts.CaseSectionsKit');

  /* ----- capabilities ----- */
  function rows() { return $$('.cs-cap', now.st.cx).filter(function (r) { return !r.hidden; }); }

  function indicator(jump) {
    if (!now.st.cur) return; var b = $('.cx-row', now.st.cur), ind = now.st.ind, list = $('.cx-list', now.st.cx);
    ind.classList.toggle('still', !!jump);
    ind.style.height = b.offsetHeight + 'px'; ind.style.transform = 'translateY(' + (list.offsetTop + now.st.cur.offsetTop + b.offsetTop - (b.offsetParent === now.st.cur ? 0 : now.st.cur.offsetTop)) + 'px)';
    if (jump) requestAnimationFrame(function () { requestAnimationFrame(function () { ind.classList.remove('still'); }); });
  }

  function clock() { var b = $('b', now.st.ind); b.classList.remove('run'); void b.offsetWidth; if (now.st.auto) b.classList.add('run'); }

  function paint() {
    var box = $('.cx-art', now.st.cx), old = $('svg:not(.out)', box), d = $('.d', now.st.cur), cap = $('.cx-cap', now.st.cx);
    $$('svg.out', box).forEach(function (n) { n.remove(); });
    if (old) { if (reduce.matches) old.remove(); else { old.classList.remove('play'); old.classList.add('out'); setTimeout(function () { old.remove(); }, 230); } }
    box.insertAdjacentHTML('beforeend', CapArt.scene(now.st.cur.dataset.art));
    var svg = box.lastElementChild;
    if (now.st.live) svg.classList.add('play'); else { svg.style.opacity = 0; now.st.wait = svg; }
    cap.innerHTML = d.innerHTML; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
  }

  function show(row, jump) {
    if (!row || row === now.st.cur) return;
    now.st.cur = row;
    $$('.cx-row', now.st.cx).forEach(function (b) { b.setAttribute('aria-expanded', b.parentNode === row); });
    if (phone.matches) row.appendChild(now.st.stage);
    paint(); indicator(jump); clock();
  }

  function auto(on) {
    now.st.auto = on && !reduce.matches && !phone.matches; now.st.cx.classList.toggle('auto', now.st.auto);
    var b = $('.pp', now.st.cx); b.innerHTML = '<i class="fa-solid fa-' + (now.st.auto ? 'pause' : 'play') + '"></i>'; b.title = now.st.auto ? 'Pause' : 'Play'; b.setAttribute('aria-label', now.st.auto ? 'Pause the tour' : 'Play the tour');
    clock();
  }

  function next(step) { var r = rows(), i = r.indexOf(now.st.cur); show(r[(i + step + r.length) % r.length]); }

  function layout() {
    if (!now.st) return;
    if (phone.matches) { if (now.st.cur && now.st.stage.parentNode !== now.st.cur) now.st.cur.appendChild(now.st.stage); if (now.st.auto) auto(false); } else if (now.st.stage.parentNode !== now.st.cx) now.st.cx.appendChild(now.st.stage);
    indicator(true);
  }

  return { rows, indicator, clock, paint, show, auto, next, layout };
});
