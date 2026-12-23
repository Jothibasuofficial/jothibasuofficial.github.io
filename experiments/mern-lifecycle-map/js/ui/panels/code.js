/** The code that is running. */
JB.module('pg.mernLifecycleMap.parts.PanelsCode', (JB) => {
  const Component = JB.require('core.Component');
  const { replay } = JB.require('dom');
  const F = JB.require('pg.mernLifecycleMap.format');

  /** Scroll `child` into view inside `box` only (never the page). */
  function scrollWithin(box, child, smooth) {
    if (!box || !child) return;
    const top = child.offsetTop - box.offsetTop, bottom = top + child.offsetHeight;
    const pad = 24;
    let to = null;
    if (top < box.scrollTop + pad) to = top - pad;
    else if (bottom > box.scrollTop + box.clientHeight - pad) to = bottom - box.clientHeight + pad;
    if (to != null) box.scrollTo({ top: Math.max(0, to), behavior: smooth ? 'smooth' : 'auto' });
  }

  class CodePanel extends Component {
    static defaults = { reduced: false, fileEl: null };
    setCode(sc) {
      this.el.innerHTML = sc.code.map((l, i) => '<span class="ln" data-line="' + (i + 1) + '"><i>' + (i + 1) + '</i><code>' + (F.jsHtml(l) || ' ') + '</code></span>').join('');
      this.lines = Array.from(this.el.children);
      this.key = null;
      this.el.scrollTop = 0;
      if (this.opts.fileEl) this.opts.fileEl.textContent = sc.method + ' ' + sc.url;
    }
    highlight(range) {
      const key = range ? range.join('-') : '';
      if (key === this.key) return;
      this.key = key;
      this.lines.forEach((ln, i) => {
        const hot = !!range && i + 1 >= range[0] && i + 1 <= range[1];
        ln.classList.toggle('hot', hot);
        if (hot) replay(ln, 'flash');
      });
      if (range) scrollWithin(this.el, this.lines[range[0] - 1], !this.opts.reduced);
    }
  }

  return { scrollWithin, CodePanel };
});
