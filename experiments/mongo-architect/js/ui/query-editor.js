/**
 * QueryEditor: a textarea layered over a syntax-highlighted <pre>, with a line
 * gutter, read-only / edit modes and inline parse-error marking.
 * Highlighting reuses the core tokenizer, so colours always match the parser.
 *
 * Emits 'input' (text) while editing and 'submit' on mod+Enter.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.QueryEditor', function (JB) {
    const Component = JB.require('core.Component');
    const { esc, qs } = JB.require('dom');
    const { tokenize, lineCol } = JB.require('pg.mongoArchitect.literal');

    const KEYWORDS = new Set(['db', 'true', 'false', 'null', 'undefined', 'new']);

    /** Tokens -> highlighted HTML; `errPos` wraps the offending token in <mark>. */
    function highlight(src, errPos) {
      const toks = tokenize(src);
      const sig = toks.map((t, i) => i).filter((i) => toks[i].type !== 'ws' && toks[i].type !== 'comment');
      const nextSig = (i) => { const k = sig.indexOf(i); return k >= 0 && k + 1 < sig.length ? toks[sig[k + 1]] : null; };
      const prevSig = (i) => { const k = sig.indexOf(i); return k > 0 ? toks[sig[k - 1]] : null; };
      let marked = errPos == null || errPos < 0;
      let html = toks.map((t, i) => {
        const text = src.slice(t.start, t.end);
        let cls = '';
        const nx = nextSig(i), pv = prevSig(i);
        if (t.type === 'comment') cls = 'cmt';
        else if (t.type === 'string') cls = nx && nx.value === ':' ? 'key' : /^\$/.test(t.value) ? 'op' : 'str';
        else if (t.type === 'number') cls = 'num';
        else if (t.type === 'regex') cls = 're';
        else if (t.type === 'ident') {
          if (/^\$/.test(t.value)) cls = 'op';
          else if (nx && nx.value === ':') cls = 'key';
          else if (KEYWORDS.has(t.value)) cls = 'kw';
          else if (pv && pv.value === '.' && nx && nx.value === '(') cls = 'fn';
          else if (nx && nx.value === '(') cls = 'call';
          else if (pv && pv.value === '.') cls = 'coll';
        } else if (t.type === 'punct') cls = 'pun';
        else if (t.type === 'unknown') cls = 'bad';
        let out = cls ? '<span class="tk-' + cls + '">' + esc(text) + '</span>' : esc(text);
        if (!marked && t.type !== 'ws' && errPos >= t.start && errPos < t.end) { out = '<mark class="ma-err">' + out + '</mark>'; marked = true; }
        return out;
      }).join('');
      if (!marked) html += '<mark class="ma-err ma-err-eof"> </mark>';
      return html + '\n';
    }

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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
