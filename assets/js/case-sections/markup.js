/** Markup of both sections. */
JB.module('caseArt.parts.CaseSectionsMarkup', (JB) => {
  const CapArt = JB.require('caseArt.CapArt');
  const EngArt = JB.require('caseArt.EngArt');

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

  return { caps, eng };
});
