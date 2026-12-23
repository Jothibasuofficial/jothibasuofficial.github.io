/** Shared by the parts of narrator.js. */
JB.module('pg.stackVsHeap.parts.NarratorKit', () => {
  const B = (n) => '≈ ' + n + ' B';
  const tag = (n) => '#' + n.id + ' ' + n.label;
  const same = (a, b) => a && b && a.kind === b.kind && (a.kind === 'ref' ? a.ref === b.ref : a.display === b.display && a.type === b.type);
  const list = (xs) => xs.map((x) => '`' + x + '`').join(', ');

  return { B, tag, same, list };
});
