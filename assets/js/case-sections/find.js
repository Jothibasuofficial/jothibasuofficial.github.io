/** Finding within a case study. */
JB.module('caseArt.parts.CaseSectionsFind', (JB) => {
  const { $$ } = JB.require('caseArt.parts.CaseSectionsKit');

  /* ----- find ----- */
  function mark(el, q) { var t = el.dataset.raw || (el.dataset.raw = el.textContent), x = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }; el.innerHTML = q ? t.split(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig')).map(function (s, i) { return i % 2 ? '<mark>' + x(s) + '</mark>' : x(s); }).join('') : x(t); }

  function filter(sel, root, q) { var n = 0; $$(sel, root).forEach(function (r) { var tx = $$('.t,.d', r).filter(function (x) { return !x.closest('.cx-stage'); }), ok = !q || tx.some(function (x) { return (x.dataset.raw || x.textContent).toLowerCase().indexOf(q.toLowerCase()) > -1; }); r.hidden = !ok; if (ok) n++; tx.forEach(function (x) { mark(x, ok ? q : ''); }); }); return n; }

  return { filter };
});
