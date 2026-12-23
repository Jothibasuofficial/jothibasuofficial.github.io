/** Markup of one region card. */
JB.module('pg.devopsTycoon.parts.NodeGridCard', (JB) => {
  const { esc } = JB.require('dom');
  const { fmt } = JB.require('pg.devopsTycoon.parts.NodeGridKit');

  function cardHTML(n, i) {
    const r = n.region;
    return '<button type="button" class="dt-node" data-node="' + esc(n.id) + '" data-state="ok" aria-pressed="false" style="--d:' + i * 70 + 'ms">' +
      '<span class="dt-node-flag" aria-hidden="true">Targeted</span>' +
      '<span class="dt-node-top">' +
        '<span class="dt-node-name"><b>' + esc(r.name) + '</b><small>' + esc(n.id) + ' cluster · ' + esc(r.role) + '</small></span>' +
        '<span class="dt-dot" aria-hidden="true"></span>' +
      '</span>' +
      '<span class="dt-node-tags">' +
        '<kbd class="jb-kbd">' + (i + 1) + '</kbd>' +
        '<span class="jb-tag" data-f="cap">' + fmt(n.capacity) + ' rps</span>' +
        (r.multiplier !== 1 ? '<span class="jb-tag">' + r.multiplier + '× demand</span>' : '') +
        (r.vault ? '<span class="jb-tag">standby</span>' : '') +
        '<span class="jb-badge accent dt-b" data-b="cache" hidden><i class="fa-solid fa-bolt" aria-hidden="true"></i><span></span></span>' +
        '<span class="jb-badge dt-b dt-b-vault" data-b="vault" hidden><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><span>Absorbing</span></span>' +
        '<span class="jb-badge danger dt-b" data-b="degraded" hidden><i class="fa-solid fa-temperature-arrow-up" aria-hidden="true"></i><span></span></span>' +
      '</span>' +
      '<span class="dt-node-load"><span>CPU load</span><b class="jb-mono" data-f="util">0%</b></span>' +
      '<span class="jb-meter" aria-hidden="true"><i data-f="bar"></i></span>' +
      '<svg class="dt-spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path class="area" d=""/><polyline class="line" points=""/><line class="limit" x1="0" x2="100" y1="8" y2="8"/></svg>' +
      '<span class="dt-tel">' +
        '<span><span>Ingress</span><b class="jb-mono dt-c-accent" data-f="in">0</b></span>' +
        '<span><span>Local dropped</span><b class="jb-mono dt-c-danger" data-f="drop">0</b></span>' +
        '<span><span>Queue wait</span><b class="jb-mono" data-f="wait">0ms</b></span>' +
        '<span><span>Demand</span><b class="jb-mono" data-f="demand">0%</b></span>' +
      '</span>' +
    '</button>';
  }

  return { cardHTML };
});
