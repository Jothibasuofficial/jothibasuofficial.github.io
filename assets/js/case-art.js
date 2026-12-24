/* Case-study drawings.
   CapArt.scene('status|Sent,Testing,Ready')  one animated scene per capability (400 x 280)
   CapArt.icon('status')                      its small list icon
   EngArt.glyph('Hosted on AWS')              one line drawing per engineering highlight (132 x 84)
   Motion classes live in assets/css/case-study/motion.css. Every element rests in its final state, so with
   reduced motion the finished drawing is simply shown. --d is the delay in seconds. */
JB.module('caseArt.CapArt', (JB) => {
  var S = {
    ...JB.require('caseArt.parts.CaseArtScenesWork'),
    ...JB.require('caseArt.parts.CaseArtScenesChecks'),
    ...JB.require('caseArt.parts.CaseArtScenesPeople'),
    ...JB.require('caseArt.parts.CaseArtScenesNumbers'),
    ...JB.require('caseArt.parts.CaseArtScenesDaily'),
  };

  var ICON = { checklist: 'list-check', mapping: 'shuffle', scatter: 'magnifying-glass-chart', docscan: 'file-circle-check', sampling: 'braille', flow: 'arrows-turn-to-dots', signature: 'signature', request: 'comments', report: 'file-lines', idcheck: 'id-card', screening: 'user-shield', match: 'code-compare', gauge: 'gauge-high', alert: 'triangle-exclamation', monitor: 'heart-pulse', slots: 'folder-open', stages: 'user-check', dashboard: 'table-columns', library: 'folder', chart: 'chart-column', community: 'circle-nodes', status: 'bell', share: 'user-lock', glucose: 'chart-line', invoice: 'receipt', kanban: 'arrow-right-arrow-left', roles: 'key', layout: 'object-group', qr: 'qrcode', subs: 'toggle-on', brand: 'swatchbook', gallery: 'images', responsive: 'laptop-code', reminder: 'pills', bands: 'weight-scale', courses: 'book-open', progress: 'chart-pie' };

  function parse(s) { var p = String(s || '').split('|'); return { k: S[p[0]] ? p[0] : 'checklist', p: p.slice(1) }; }
  return {
    keys: Object.keys(S),
    has: function (s) { return !!S[String(s || '').split('|')[0]]; },
    icon: function (s) { return 'fa-' + (ICON[parse(s).k] || 'check'); },
    scene: function (s) { var q = parse(s); return '<svg class="ca" viewBox="0 0 400 280" aria-hidden="true" focusable="false">' + S[q.k](q.p) + '</svg>'; }
  };
});
