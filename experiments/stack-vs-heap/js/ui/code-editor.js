/**
 * CodeEditor: a dependency-free code editor. A real <textarea> (native undo,
 * selection, mobile keyboards, screen readers) sits over a syntax-highlighted
 * <pre> that scrolls in lockstep, with a line-number gutter and animated
 * "current statement" / "error" bands.
 *
 *   const ed = new CodeEditor(el).mount();  ed.value = 'let a = 1;';  ed.setActive(1, 1);
 * Emits: 'input' (user edits).
 * Keys: Tab / Shift+Tab indent / outdent, Enter keeps indentation,
 *       Esc then Tab moves focus out (so the editor is never a keyboard trap).
 */
JB.module('pg.stackVsHeap.CodeEditor', (JB) => {
  const { highlight } = JB.require('pg.stackVsHeap.parts.CodeEditorPaint');
  const CodeEditorPaint = JB.require('pg.stackVsHeap.parts.CodeEditorPaint').CodeEditorPaint;

  class CodeEditor extends CodeEditorPaint {
    static defaults = { label: 'JavaScript source code', indent: '  ' };

    init() {
      this.el.classList.add('svh-editor');
      this.el.innerHTML =
        '<div class="svh-gutter" aria-hidden="true"><div class="svh-gutter-in"></div></div>' +
        '<div class="svh-code">' +
          '<div class="svh-layer" aria-hidden="true"><div class="svh-band" hidden></div><pre class="svh-hl"><code></code></pre></div>' +
          '<textarea class="svh-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea>' +
        '</div>';
      this.ta = this.el.querySelector('.svh-ta');
      this.ta.setAttribute('aria-label', this.opts.label);
      this.code = this.el.querySelector('.svh-hl code');
      this.layer = this.el.querySelector('.svh-layer');
      this.gutter = this.el.querySelector('.svh-gutter-in');
      this.band = this.el.querySelector('.svh-band');
      this.escArmed = false;
      this.active = null;
      this.listen(this.ta, 'input', () => { this.paint(); this.emit('input', this.value); });
      this.listen(this.ta, 'scroll', () => this.sync(), { passive: true });
      this.listen(this.ta, 'keydown', (e) => this.onKey(e));
      this.listen(this.ta, 'blur', () => { this.escArmed = false; });
      this.listen(this.gutter, 'click', (e) => { const n = e.target.closest('[data-line]'); if (n) this.emit('gutter', +n.dataset.line); });
      this.paint();
    }

    get value() { return this.ta.value; }
    set value(v) { this.ta.value = String(v == null ? '' : v); this.ta.scrollTop = 0; this.ta.scrollLeft = 0; this.clearError(); this.paint(); }

    focus() { this.ta.focus(); }

    insert(text) {
      // execCommand keeps the native undo stack; setRangeText is the fallback.
      if (!(document.execCommand && document.execCommand('insertText', false, text))) {
        this.ta.setRangeText(text, this.ta.selectionStart, this.ta.selectionEnd, 'end');
        this.ta.dispatchEvent(new Event('input'));
      }
    }

    onKey(e) {
      const ta = this.ta, ind = this.opts.indent;
      if (e.key === 'Escape') { this.escArmed = true; return; }
      if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (this.escArmed) { this.escArmed = false; return; }       // let focus move on
        e.preventDefault();
        const s = ta.selectionStart, v = ta.value;
        const ls = v.lastIndexOf('\n', s - 1) + 1;
        if (e.shiftKey) {
          const n = v.slice(ls, ls + ind.length).match(/^ */)[0].length;
          if (n) { ta.setSelectionRange(ls, ls + n); this.insert(''); ta.setSelectionRange(Math.max(ls, s - n), Math.max(ls, s - n)); }
        } else this.insert(ind);
        return;
      }
      this.escArmed = false;
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        const s = ta.selectionStart, v = ta.value;
        const ls = v.lastIndexOf('\n', s - 1) + 1;
        const lead = v.slice(ls, s).match(/^[ \t]*/)[0];
        const extra = /[{[(]\s*$/.test(v.slice(ls, s)) ? ind : '';
        e.preventDefault();
        this.insert('\n' + lead + extra);
      }
    }
  }
  CodeEditor.highlight = highlight;
  return CodeEditor;
});
