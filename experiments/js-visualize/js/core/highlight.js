/**
 * Syntax highlighter for the editor overlay. Reuses the interpreter's lexer in
 * tolerant mode so colouring always matches how the code will be parsed.
 * Pure: returns an HTML string (every source character escaped, wrapped in
 * <span class="tk-*">). Multi-line tokens are split per line so each line's
 * markup is balanced.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.highlight', function (JB) {
    const { tokenize } = JB.require('pg.jsVisualize.lexer');
    const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
    const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);
    const BUILTINS = new Set(['console', 'Promise', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'queueMicrotask', 'Math', 'JSON', 'Object', 'Array', 'String', 'Number', 'Boolean', 'Error', 'TypeError', 'RangeError', 'Date', 'performance']);

    function classify(t, prev, next) {
      switch (t.type) {
        case 'keyword': return LITERALS.has(t.value) ? 'lit' : (t.value === 'this' ? 'lit' : 'kw');
        case 'num': return 'num';
        case 'string': case 'template': return 'str';
        case 'comment': return 'com';
        case 'error': return 'err';
        case 'punc': return 'punc';
        case 'name':
          if (prev && prev.type === 'punc' && (prev.value === '.' || prev.value === '?.')) return next && next.type === 'punc' && next.value === '(' ? 'fn' : 'prop';
          if (next && next.type === 'punc' && next.value === '(') return 'fn';
          if (LITERALS.has(t.value)) return 'lit';
          if (BUILTINS.has(t.value)) return 'bi';
          return 'id';
        default: return '';
      }
    }

    const wrap = (cls, text) => text.split('\n').map((part) => (part ? '<span class="tk-' + cls + '">' + esc(part) + '</span>' : '')).join('\n');

    /** @returns {string} highlighted HTML for `src` */
    function highlight(src) {
      src = String(src == null ? '' : src);
      const toks = tokenize(src, { tolerant: true, comments: true });
      let out = '', last = 0;
      const code = toks.filter((t) => t.type !== 'comment');
      const at = new Map(code.map((t, k) => [t, k]));
      toks.forEach((t) => {
        out += esc(src.slice(last, t.start));
        let prev = null, next = null;
        if (t.type === 'name') { const k = at.get(t); prev = code[k - 1]; next = code[k + 1]; }
        const cls = classify(t, prev, next);
        const text = src.slice(t.start, t.end);
        out += cls && cls !== 'id' && cls !== 'punc' ? wrap(cls, text) : esc(text);
        last = t.end;
      });
      out += esc(src.slice(last));
      return out;
    }

    return { highlight, esc };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
