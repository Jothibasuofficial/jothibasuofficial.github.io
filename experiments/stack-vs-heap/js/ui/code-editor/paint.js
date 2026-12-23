/** Highlighted code and line bands. */
JB.module('pg.stackVsHeap.parts.CodeEditorPaint', (JB) => {
  const Component = JB.require('core.Component');
  const { tokenize } = JB.require('pg.stackVsHeap.lexer');
  const { esc } = JB.require('dom');

  const CLS = { keyword: 'tk-k', literal: 'tk-l', string: 'tk-s', template: 'tk-s', number: 'tk-n', comment: 'tk-c', regex: 'tk-r', punct: 'tk-p' };

  /** Highlighted HTML for a source string (exported for tests via the class). */
  function highlight(src) {
    const toks = tokenize(src);
    return toks.map((t, i) => {
      let cls = CLS[t.type];
      if (t.type === 'ident') {
        let j = i + 1; while (toks[j] && toks[j].type === 'space') j++;
        if (toks[j] && toks[j].value === '(') cls = 'tk-f';
      }
      return cls ? '<span class="' + cls + '">' + esc(t.value) + '</span>' : esc(t.value);
    }).join('');
  }

  class CodeEditorPaint extends Component {
    lineHeight() { return parseFloat(getComputedStyle(this.ta).lineHeight) || 20; }
    padTop() { return parseFloat(getComputedStyle(this.ta).paddingTop) || 0; }

    paint() {
      const src = this.ta.value;
      this.code.innerHTML = highlight(src) + '\n';
      const n = src.split('\n').length;
      if (n !== this._lines) {
        this._lines = n;
        let html = '';
        for (let i = 1; i <= n; i++) html += '<div data-line="' + i + '">' + i + '</div>';
        this.gutter.innerHTML = html;
      }
      this.markGutter();
      this.sync();
    }

    sync() {
      const x = this.ta.scrollLeft, y = this.ta.scrollTop;
      this.layer.style.transform = 'translate(' + -x + 'px,' + -y + 'px)';
      this.gutter.style.transform = 'translateY(' + -y + 'px)';
    }

    markGutter() {
      this.gutter.querySelectorAll('.on, .err').forEach((d) => d.classList.remove('on', 'err'));
      if (this.active) for (let l = this.active.line; l <= this.active.end; l++) { const d = this.gutter.children[l - 1]; if (d) d.classList.add(this.active.tone === 'error' ? 'err' : 'on'); }
    }

    /** Highlight lines [line, end] as the statement that just ran; scroll it into view if hidden. */
    setActive(line, end, tone) {
      if (!line) { this.clearActive(); return; }
      end = Math.max(line, end || line);
      const lh = this.lineHeight();
      this.active = { line, end, tone: tone || 'run' };
      this.band.hidden = false;
      this.band.classList.toggle('is-error', tone === 'error');
      this.band.style.top = (this.padTop() + (line - 1) * lh) + 'px';
      this.band.style.height = ((end - line + 1) * lh) + 'px';
      JB.dom.replay(this.band, 'svh-band-in');
      this.markGutter();
      this.reveal(line, end);
    }

    clearActive() { this.active = null; this.band.hidden = true; this.markGutter(); }
    clearError() { if (this.active && this.active.tone === 'error') this.clearActive(); }

    /** Monaco's revealLineInCenterIfOutsideViewport, for a textarea. */
    reveal(line, end) {
      const lh = this.lineHeight(), top = this.padTop() + (line - 1) * lh, bottom = this.padTop() + end * lh;
      const view = this.ta.clientHeight;
      if (top < this.ta.scrollTop || bottom > this.ta.scrollTop + view) {
        this.ta.scrollTo({ top: Math.max(0, top - view / 2 + lh), behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }
  }

  return { CodeEditorPaint, highlight };
});
