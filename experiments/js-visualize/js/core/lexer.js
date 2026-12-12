/**
 * Lexer: turns JavaScript source into tokens with line/column positions.
 *
 * Shared by the parser (strict mode: throws a JSError('SyntaxError') with a
 * line number) and the editor's syntax highlighter (tolerant mode: never throws,
 * keeps comments and emits `error` tokens for anything it cannot read).
 * Pure and DOM-free.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.lexer', function () {
    const KEYWORDS = new Set([
      'var', 'let', 'const', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'break', 'continue',
      'new', 'typeof', 'instanceof', 'in', 'of', 'delete', 'void', 'true', 'false', 'null', 'this', 'throw',
      'try', 'catch', 'finally', 'async', 'await', 'switch', 'case', 'default', 'class', 'extends', 'super',
      'import', 'export', 'yield', 'with', 'debugger',
    ]);
    /** Words that are keywords only in some positions: the parser treats them as names elsewhere. */
    const CONTEXTUAL = new Set(['of', 'async', 'let']);
    const PUNCS = [
      '>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=',
      '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '**', '<<', '>>', '&=', '|=', '^=',
      '{', '}', '(', ')', '[', ']', ';', ',', '<', '>', '+', '-', '*', '/', '%', '=', '!', '?', ':', '.', '&', '|', '^', '~',
    ];
    const ID_START = /[A-Za-z_$\u00C0-\uFFFF]/;
    const ID_PART = /[\w$\u00C0-\uFFFF]/;
    const NUM = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)/;

    /** A JavaScript-level error (SyntaxError while parsing) carrying its source position. */
    class JSError extends Error {
      constructor(name, message, line, col) { super(message); this.name = name; this.line = line || 0; this.col = col || 0; }
    }

    const ESCAPES = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };

    /**
     * @param {string} src
     * @param {{ tolerant?: boolean, comments?: boolean, line?: number, offset?: number }} [opts]
     *   line/offset shift positions (used for expressions inside template literals)
     */
    function tokenize(src, opts) {
      const o = Object.assign({ tolerant: false, comments: false, line: 1, offset: 0 }, opts);
      const toks = [];
      let i = 0, line = o.line, lineStart = 0, nl = false;
      const fail = (msg) => { throw new JSError('SyntaxError', msg, line, i - lineStart + 1); };
      const push = (type, value, start, startLine, extra) => {
        const t = Object.assign({ type, value, start: start + o.offset, end: i + o.offset, line: startLine, col: start - lineStart + 1, nl }, extra);
        toks.push(t); nl = false; return t;
      };

      function readEscape(quote) {
        const c = src[i + 1];
        if (c === undefined) fail('Unterminated string');
        if (c === '\n') { i += 2; line++; lineStart = i; return ''; }
        if (c === 'u') {
          if (src[i + 2] === '{') { const e = src.indexOf('}', i); const cp = parseInt(src.slice(i + 3, e), 16); i = e + 1; return String.fromCodePoint(cp); }
          const cp = parseInt(src.slice(i + 2, i + 6), 16); i += 6; return String.fromCharCode(cp);
        }
        if (c === 'x') { const cp = parseInt(src.slice(i + 2, i + 4), 16); i += 4; return String.fromCharCode(cp); }
        i += 2;
        return ESCAPES[c] !== undefined && !(c === '0' && /\d/.test(src[i] || '')) ? ESCAPES[c] : c === quote ? quote : c;
      }

      function readString(q) {
        const start = i, startLine = line;
        i++;
        let out = '';
        while (i < src.length && src[i] !== q) {
          if (src[i] === '\\') { out += readEscape(q); continue; }
          if (src[i] === '\n') fail('Unterminated string literal');
          out += src[i++];
        }
        if (src[i] !== q) fail('Unterminated string literal');
        i++;
        return push('string', out, start, startLine);
      }

      /** Skip over a nested quoted region inside a template expression. */
      function skipQuoted(q) {
        i++;
        while (i < src.length && src[i] !== q) {
          if (src[i] === '\\') i++;
          else if (q === '`' && src[i] === '$' && src[i + 1] === '{') { i += 2; skipBraces(); continue; }
          if (src[i] === '\n') { line++; lineStart = i + 1; }
          i++;
        }
        i++;
      }
      function skipBraces() {
        let depth = 1;
        while (i < src.length && depth > 0) {
          const c = src[i];
          if (c === '"' || c === "'" || c === '`') { skipQuoted(c); continue; }
          if (c === '{') depth++;
          else if (c === '}') { depth--; if (!depth) break; }
          else if (c === '\n') { line++; lineStart = i + 1; }
          i++;
        }
        if (src[i] !== '}') fail('Unterminated template expression');
      }

      function readTemplate() {
        const start = i, startLine = line;
        i++;
        const quasis = [], exprs = [];
        let cur = '';
        while (i < src.length && src[i] !== '`') {
          if (src[i] === '\\') { cur += readEscape('`'); continue; }
          if (src[i] === '$' && src[i + 1] === '{') {
            quasis.push(cur); cur = '';
            i += 2;
            const eStart = i, eLine = line;
            skipBraces();
            exprs.push({ src: src.slice(eStart, i), line: eLine, offset: eStart + o.offset });
            i++;
            continue;
          }
          if (src[i] === '\n') { line++; lineStart = i + 1; }
          cur += src[i++];
        }
        if (src[i] !== '`') fail('Unterminated template literal');
        i++;
        quasis.push(cur);
        return push('template', { quasis, exprs }, start, startLine);
      }

      while (i < src.length) {
        const c = src[i];
        if (c === '\n') { i++; line++; lineStart = i; nl = true; continue; }
        if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '\u00a0' || c === '\ufeff') { i++; continue; }
        const saved = { i, line, lineStart };
        try {
          if (c === '/' && src[i + 1] === '/') {
            const start = i; const e = src.indexOf('\n', i); i = e < 0 ? src.length : e;
            if (o.comments) { const keepNl = nl; push('comment', src.slice(start, i), start, line); nl = keepNl; }
            continue;
          }
          if (c === '/' && src[i + 1] === '*') {
            const start = i, startLine = line; const e = src.indexOf('*/', i + 2);
            if (e < 0) fail('Unterminated comment');
            for (let k = i; k < e; k++) if (src[k] === '\n') { line++; lineStart = k + 1; nl = true; }
            i = e + 2;
            if (o.comments) { const keepNl = nl; push('comment', src.slice(start, i), start, startLine); nl = keepNl; }
            continue;
          }
          if (c === '"' || c === "'") { readString(c); continue; }
          if (c === '`') { readTemplate(); continue; }
          if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) {
            const m = NUM.exec(src.slice(i));
            const start = i; i += m[0].length;
            if (src[i] === 'n') fail('BigInt literals are not supported in this visualizer');
            if (ID_START.test(src[i] || '')) fail('Invalid or unexpected token');
            const raw = m[0].replace(/_/g, '');
            push('num', /^0[oO]/.test(raw) ? parseInt(raw.slice(2), 8) : Number(raw), start, line, { raw: m[0] });
            continue;
          }
          if (ID_START.test(c)) {
            const start = i;
            while (i < src.length && ID_PART.test(src[i])) i++;
            const word = src.slice(start, i);
            push(KEYWORDS.has(word) ? 'keyword' : 'name', word, start, line);
            continue;
          }
          const p = PUNCS.find((s) => src.startsWith(s, i));
          if (p) {
            const start = i;
            // `a?.5:1` is a conditional, not optional chaining
            if (p === '?.' && /\d/.test(src[i + 2] || '')) { i += 1; push('punc', '?', start, line); continue; }
            i += p.length;
            push('punc', p, start, line);
            continue;
          }
          fail('Invalid or unexpected token \'' + c + '\'');
        } catch (err) {
          if (!o.tolerant || !(err instanceof JSError)) throw err;
          // Tolerant mode: swallow the rest of the line as an error token and keep going
          i = saved.i; line = saved.line; lineStart = saved.lineStart;
          const start = i; const e = src.indexOf('\n', i);
          i = e < 0 ? src.length : e;
          if (i === start) i++;
          push('error', src.slice(start, i), start, line);
        }
      }
      if (!o.tolerant) push('eof', null, i, line);
      return toks;
    }

    return { tokenize, JSError, KEYWORDS, CONTEXTUAL };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
