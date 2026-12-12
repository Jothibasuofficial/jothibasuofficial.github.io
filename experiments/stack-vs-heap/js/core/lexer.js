/**
 * Lexer: a small, forgiving JavaScript tokenizer. Pure and DOM-free.
 * Used twice: by the instrumenter (so brackets inside strings, templates and
 * comments never confuse statement splitting) and by the code editor (syntax
 * highlighting). It never throws: unterminated input becomes a final token.
 *
 *   tokenize('let a = "x"; // hi') -> [{ type: 'keyword', value: 'let', start, end, line }, ...]
 *   types: space | newline | comment | string | template | regex | number | keyword | literal | ident | punct
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.lexer', function () {
    const KEYWORDS = new Set(('break case catch class const continue debugger default delete do else export extends finally for function if import in ' +
      'instanceof let new of return super switch this throw try typeof var void while with yield async await static get set').split(' '));
    const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);
    // Longest first so ">>>=" wins over ">".
    const PUNCT = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--',
      '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>', '{', '}', '(', ')', '[', ']', ';', ',', '<', '>', '+', '-', '*', '/', '%', '&', '|', '^', '!', '~', '?', ':', '=', '.', '@', '#'];
    // After these tokens a "/" starts a regex literal rather than a division.
    const REGEX_AFTER_KW = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'yield', 'await', 'instanceof']);

    const isIdStart = (c) => /[A-Za-z_$À-￿]/.test(c);
    const isId = (c) => /[\w$À-￿]/.test(c);

    function tokenize(src) {
      const s = String(src == null ? '' : src);
      const out = [];
      let i = 0, line = 1, prevSig = null;
      const push = (type, start, end) => {
        const tok = { type, value: s.slice(start, end), start, end, line };
        out.push(tok);
        if (type !== 'space' && type !== 'newline' && type !== 'comment') prevSig = tok;
        for (let k = start; k < end; k++) if (s.charCodeAt(k) === 10) line++;
        return tok;
      };
      const regexAllowed = () => !prevSig ||
        (prevSig.type === 'punct' && !/^[)\]}]$/.test(prevSig.value) && prevSig.value !== '++' && prevSig.value !== '--') ||
        (prevSig.type === 'keyword' && REGEX_AFTER_KW.has(prevSig.value));

      while (i < s.length) {
        const c = s[i], start = i;
        if (c === '\n') { push('newline', i, ++i); continue; }
        if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === ' ') {
          while (i < s.length && /[ \t\r\f\v ]/.test(s[i])) i++;
          push('space', start, i); continue;
        }
        if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; push('comment', start, i); continue; }
        if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; push('comment', start, i); continue; }
        if (c === '"' || c === "'") {
          i++;
          while (i < s.length && s[i] !== c && s[i] !== '\n') i += s[i] === '\\' ? 2 : 1;
          if (s[i] === c) i++;
          push('string', start, Math.min(i, s.length)); continue;
        }
        if (c === '`') { i = scanTemplate(s, i + 1); push('template', start, i); continue; }
        if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
          if (c === '0' && /[xXbBoO]/.test(s[i + 1] || '')) { i += 2; while (i < s.length && /[0-9a-fA-F_]/.test(s[i])) i++; }
          else {
            while (i < s.length && /[0-9_]/.test(s[i])) i++;
            if (s[i] === '.') { i++; while (i < s.length && /[0-9_]/.test(s[i])) i++; }
            if (/[eE]/.test(s[i] || '') && /[-+0-9]/.test(s[i + 1] || '')) { i += 2; while (i < s.length && /[0-9]/.test(s[i])) i++; }
          }
          if (s[i] === 'n') i++;
          push('number', start, i); continue;
        }
        if (isIdStart(c)) {
          while (i < s.length && isId(s[i])) i++;
          const word = s.slice(start, i);
          const afterDot = prevSig && prevSig.type === 'punct' && (prevSig.value === '.' || prevSig.value === '?.');
          push(afterDot ? 'ident' : LITERALS.has(word) ? 'literal' : KEYWORDS.has(word) ? 'keyword' : 'ident', start, i); continue;
        }
        if (c === '/' && regexAllowed()) {
          let j = i + 1, inClass = false, ok = false;
          while (j < s.length && s[j] !== '\n') {
            if (s[j] === '\\') { j += 2; continue; }
            if (s[j] === '[') inClass = true; else if (s[j] === ']') inClass = false;
            else if (s[j] === '/' && !inClass) { ok = true; j++; break; }
            j++;
          }
          if (ok) { while (j < s.length && /[a-z]/i.test(s[j])) j++; i = j; push('regex', start, i); continue; }
        }
        const p = PUNCT.find((op) => s.startsWith(op, i));
        i += p ? p.length : 1;
        push('punct', start, i);
      }
      return out;
    }

    /** Scan a template literal body starting after the opening backtick; returns the index after the closing one. */
    function scanTemplate(s, i) {
      while (i < s.length) {
        const c = s[i];
        if (c === '\\') { i += 2; continue; }
        if (c === '`') return i + 1;
        if (c === '$' && s[i + 1] === '{') {
          let depth = 1; i += 2;
          while (i < s.length && depth > 0) {
            const d = s[i];
            if (d === '\\') { i += 2; continue; }
            if (d === '`') { i = scanTemplate(s, i + 1); continue; }
            if (d === '"' || d === "'") { const q = d; i++; while (i < s.length && s[i] !== q && s[i] !== '\n') i += s[i] === '\\' ? 2 : 1; i++; continue; }
            if (d === '{') depth++; else if (d === '}') depth--;
            i++;
          }
          continue;
        }
        i++;
      }
      return s.length;
    }

    const isSignificant = (t) => t.type !== 'space' && t.type !== 'newline' && t.type !== 'comment';

    return { tokenize, isSignificant, KEYWORDS, LITERALS };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
