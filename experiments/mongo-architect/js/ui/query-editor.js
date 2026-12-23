/**
 * QueryEditor: a textarea layered over a syntax-highlighted <pre>, with a line
 * gutter, read-only / edit modes and inline parse-error marking.
 * Highlighting reuses the core tokenizer, so colours always match the parser.
 *
 * Emits 'input' (text) while editing and 'submit' on mod+Enter.
 */
JB.module('pg.mongoArchitect.QueryEditor', (JB) => {
  const Component = JB.require('core.Component');
  const { qs } = JB.require('dom');
  const { lineCol } = JB.require('pg.mongoArchitect.literal');
  const { highlight } = JB.require('pg.mongoArchitect.parts.QueryEditorHighlight');

  class QueryEditor extends Component {
    init() {
      this.ta = qs('textarea', this.el);
      this.code = qs('.ma-hl code', this.el);
      this.pre = qs('.ma-hl', this.el);
      this.gutter = qs('.ma-gutter', this.el);
      this.errPos = null;
      this.listen(this.ta, 'input', () => { this.errPos = null; this.paint(); this.emit('input', this.ta.value); });
      this.listen(this.ta, 'scroll', () => this.sync());
      this.listen(this.ta, 'keydown', (e) => {
        if (this.ta.readOnly) return;
        if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          const { selectionStart: s, selectionEnd: en, value: v } = this.ta;
          this.ta.value = v.slice(0, s) + '  ' + v.slice(en);
          this.ta.selectionStart = this.ta.selectionEnd = s + 2;
          this.ta.dispatchEvent(new Event('input'));
        }
      });
    }

    get value() { return this.ta.value; }
    get editable() { return !this.ta.readOnly; }

    setText(text) { this.ta.value = text; this.errPos = null; this.paint(); this.ta.scrollTop = 0; this.sync(); }

    setEditable(on) {
      this.ta.readOnly = !on;
      this.el.classList.toggle('is-editing', on);
      this.ta.setAttribute('aria-readonly', String(!on));
      if (on) { this.ta.focus(); const end = this.ta.value.length; this.ta.setSelectionRange(end, end); }
    }

    paint() {
      this.code.innerHTML = highlight(this.ta.value, this.errPos);
      const lines = this.ta.value.split('\n').length;
      const errLine = this.errPos != null ? lineCol(this.ta.value, this.errPos).line : -1;
      let g = '';
      for (let i = 1; i <= lines; i++) g += '<span' + (i === errLine ? ' class="is-err"' : '') + '>' + i + '</span>';
      this.gutter.innerHTML = g;
      this.sync();
    }

    sync() {
      this.pre.scrollTop = this.ta.scrollTop;
      this.pre.scrollLeft = this.ta.scrollLeft;
      this.gutter.scrollTop = this.ta.scrollTop;
    }

    showError(err) {
      this.errPos = err && err.pos >= 0 ? err.pos : this.ta.value.length;
      this.paint();
      JB.dom.replay(this.el, 'jb-anim-shake');
    }

    clearError() { if (this.errPos != null) { this.errPos = null; this.paint(); } }

    /** Flash the whole editor (used when Analyze runs). */
    flash() { JB.dom.replay(this.el, 'ma-scan'); }
  }
  QueryEditor.highlight = highlight;
  return QueryEditor;
});
