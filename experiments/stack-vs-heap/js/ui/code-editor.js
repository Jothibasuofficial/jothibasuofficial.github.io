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
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.CodeEditor', function (JB) {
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

    class CodeEditor extends Component {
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
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
