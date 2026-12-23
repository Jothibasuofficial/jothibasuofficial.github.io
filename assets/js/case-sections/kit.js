/** Shared by the parts of case-sections.js. */
JB.module('caseArt.parts.CaseSectionsKit', () => {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 700px)');
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var now = { st: null, seen: null }; // the case study on screen

  return { reduce, phone, $, $$, now };
});
