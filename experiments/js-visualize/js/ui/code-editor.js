/**
 * CodeEditor: a dependency-free code editor for this playground.
 * A transparent <textarea> (real editing, undo, selection, IME, mobile keyboards)
 * sits exactly over a syntax-highlighted <pre>; both live in one scroll box, so
 * they can never drift apart. Adds a line-number gutter, an animated
 * "current line" band, an error line, Tab / Shift+Tab indentation and
 * auto-indent on Enter. Replaces the previous Monaco CDN dependency.
 *
 *   const ed = new CodeEditor(host).mount();  ed.setValue(src);  ed.setActiveLine(4);  ed.on('change', fn)
 */
JB.module('pg.jsVisualize.CodeEditor', (JB) => {
  const { h } = JB.require('dom');
  const CodeEditorView = JB.require('pg.jsVisualize.parts.CodeEditorView');

  const INDENT = '  ';

  class CodeEditor extends CodeEditorView {
    static defaults = { label: 'JavaScript source code' };

    init() {
      this.el.classList.add('jsv-ed');
      this.gutter = h('div', { class: 'jsv-ed-gutter', 'aria-hidden': 'true' });
      this.band = h('div', { class: 'jsv-ed-band', 'aria-hidden': 'true', hidden: true });
      this.errBand = h('div', { class: 'jsv-ed-band is-error', 'aria-hidden': 'true', hidden: true });
      this.code = h('code');
      this.pre = h('pre', { class: 'jsv-ed-hl', 'aria-hidden': 'true' }, this.code);
      this.input = h('textarea', { class: 'jsv-ed-input', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': this.opts.label, 'data-gramm': 'false' });
      this.scroller = h('div', { class: 'jsv-ed-scroll' },
        h('div', { class: 'jsv-ed-inner' }, this.gutter, h('div', { class: 'jsv-ed-code' }, this.band, this.errBand, this.pre, this.input)));
      this.el.appendChild(this.scroller);
      this.active = null; this.errorLine = null;
      this.listen(this.input, 'input', () => { this.render(); this.emit('change', this.input.value); });
      this.listen(this.input, 'keydown', (e) => this.onKey(e));
      this.listen(this.input, 'focus', () => this.el.classList.add('is-focused'));
      this.listen(this.input, 'blur', () => this.el.classList.remove('is-focused'));
      this.listen(this.gutter, 'click', (e) => { const n = e.target.closest('[data-line]'); if (n) this.selectLine(+n.dataset.line); });
      this.render();
    }

    getValue() { return this.input.value; }
    setValue(v) { this.input.value = String(v == null ? '' : v); this.render(); this.scroller.scrollTop = 0; this.scroller.scrollLeft = 0; }
    focus() { this.input.focus({ preventScroll: true }); }

    /** Insert text at the selection, keeping the browser's undo stack when possible. */
    insert(text) {
      const t = this.input;
      let ok = false;
      try { ok = document.execCommand && document.execCommand('insertText', false, text); } catch (e) { ok = false; }
      if (!ok) {
        t.setRangeText(text, t.selectionStart, t.selectionEnd, 'end');
        t.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    onKey(e) {
      const t = this.input;
      if (e.key === 'Escape') { t.blur(); return; }
      if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const v = t.value, s = t.selectionStart, en = t.selectionEnd;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        if (e.shiftKey) {
          if (v.slice(lineStart, lineStart + INDENT.length) === INDENT) {
            t.setSelectionRange(lineStart, lineStart + INDENT.length);
            this.insert('');
            t.setSelectionRange(Math.max(lineStart, s - INDENT.length), Math.max(lineStart, en - INDENT.length));
          }
          return;
        }
        if (s !== en && v.slice(s, en).includes('\n')) {
          const block = v.slice(lineStart, en);
          t.setSelectionRange(lineStart, en);
          this.insert(block.split('\n').map((l) => INDENT + l).join('\n'));
          return;
        }
        this.insert(INDENT);
        return;
      }
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const v = t.value, s = t.selectionStart;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        const line = v.slice(lineStart, s);
        let indent = (line.match(/^\s*/) || [''])[0];
        if (/[{[(]\s*$/.test(line)) indent += INDENT;
        e.preventDefault();
        this.insert('\n' + indent);
      }
    }
  }
  return CodeEditor;
});
