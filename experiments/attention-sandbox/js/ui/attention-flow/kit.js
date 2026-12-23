/** Shared by the parts of attention-flow.js. */
JB.module('pg.attentionSandbox.parts.AttentionFlowKit', () => {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs) => { const el = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k])); return el; };

  return { svg };
});
