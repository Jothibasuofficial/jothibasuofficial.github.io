/** Drawing: highlighted code, gutter and line bands. */
JB.module('pg.jsVisualize.parts.CodeEditorView', (JB) => {
  const Component = JB.require('core.Component');
  const { highlight } = JB.require('pg.jsVisualize.highlight');

  class CodeEditorView extends Component {
    get lineHeight() { return parseFloat(getComputedStyle(this.pre).lineHeight) || 21; }
    get padTop() { return parseFloat(getComputedStyle(this.pre).paddingTop) || 0; }

    render() {
      const v = this.input.value;
      this.code.innerHTML = highlight(v) + '\n';
      const n = v.split('\n').length;
      if (n !== this.lines) {
        this.lines = n;
        let html = '';
        for (let k = 1; k <= n; k++) html += '<span data-line="' + k + '">' + k + '</span>';
        this.gutter.innerHTML = html;
        this.markGutter();
      }
    }

    markGutter() {
      this.gutter.querySelectorAll('.is-active, .is-error').forEach((s) => s.classList.remove('is-active', 'is-error'));
      const a = this.active && this.gutter.children[this.active - 1];
      if (a) a.classList.add('is-active');
      const e = this.errorLine && this.gutter.children[this.errorLine - 1];
      if (e) e.classList.add('is-error');
    }

    placeBand(band, line) {
      band.hidden = !line;
      if (!line) return;
      band.style.transform = 'translateY(' + (this.padTop + (line - 1) * this.lineHeight) + 'px)';
      band.style.height = this.lineHeight + 'px';
    }

    /** Highlight the line being executed (null clears) and keep it in view. */
    setActiveLine(line, kind) {
      const prev = this.active;
      this.active = line || null;
      this.band.dataset.kind = kind || '';
      this.placeBand(this.band, this.active);
      if (this.active && prev !== this.active) JB.dom.replay(this.band, 'is-moved');
      this.markGutter();
      if (this.active) this.reveal(this.active);
    }

    setErrorLine(line) {
      this.errorLine = line || null;
      this.placeBand(this.errBand, this.errorLine);
      this.markGutter();
      if (this.errorLine) this.reveal(this.errorLine);
    }

    reveal(line) {
      const s = this.scroller, lh = this.lineHeight;
      const y = this.padTop + (line - 1) * lh;
      if (y >= s.scrollTop + lh && y + 2 * lh <= s.scrollTop + s.clientHeight) return;
      const top = Math.max(0, y - s.clientHeight / 2 + lh / 2);
      if (typeof s.scrollTo === 'function') s.scrollTo({ top, behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
      else s.scrollTop = top;
    }

    selectLine(line) {
      const lines = this.input.value.split('\n');
      let start = 0;
      for (let k = 0; k < line - 1; k++) start += lines[k].length + 1;
      this.focus();
      this.input.setSelectionRange(start, start + (lines[line - 1] || '').length);
    }
  }

  return CodeEditorView;
});
