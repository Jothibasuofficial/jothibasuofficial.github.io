/** Shared by the parts of map-view.js. */
JB.module('pg.mernLifecycleMap.parts.MapViewKit', () => {
  const SVGNS = 'http://www.w3.org/2000/svg';

  /** createElementNS helper: s('rect', { x: 1 }, child, …) */
  function s(tag, attrs) {
    const el = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) el.setAttribute(k, attrs[k]); });
    for (let i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(arguments[i]);
    return el;
  }
  const text = (attrs, str) => { const t = s('text', attrs); t.textContent = str; return t; };
  const toggle = (el, cls, on) => { if (el && el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on); };
  const setText = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };

  return { s, text, toggle, setText };
});
