/** Shared by the parts of fiber-link.js. */
JB.module('pg.osiModel.parts.FiberLinkKit', () => {
  const NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
    return el;
  }

  return { svg };
});
