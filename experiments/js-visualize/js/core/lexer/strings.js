/** Strings and templates. */
JB.module('pg.jsVisualize.parts.LexerStrings', (JB) => {
  const { JSError } = JB.require('pg.jsVisualize.parts.LexerKit');

  const ESCAPES = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };

  class LexerStrings {
    fail(msg) { throw new JSError('SyntaxError', msg, this.line, this.i - this.lineStart + 1); }

    push(type, value, start, startLine, extra) {
      const t = Object.assign({ type, value, start: start + this.o.offset, end: this.i + this.o.offset, line: startLine, col: start - this.lineStart + 1, nl: this.nl }, extra);
      this.toks.push(t); this.nl = false; return t;
    }

    readEscape(quote) {
      const c = this.src[this.i + 1];
      if (c === undefined) this.fail('Unterminated string');
      if (c === '\n') { this.i += 2; this.line++; this.lineStart = this.i; return ''; }
      if (c === 'u') {
        if (this.src[this.i + 2] === '{') { const e = this.src.indexOf('}', this.i); const cp = parseInt(this.src.slice(this.i + 3, e), 16); this.i = e + 1; return String.fromCodePoint(cp); }
        const cp = parseInt(this.src.slice(this.i + 2, this.i + 6), 16); this.i += 6; return String.fromCharCode(cp);
      }
      if (c === 'x') { const cp = parseInt(this.src.slice(this.i + 2, this.i + 4), 16); this.i += 4; return String.fromCharCode(cp); }
      this.i += 2;
      return ESCAPES[c] !== undefined && !(c === '0' && /\d/.test(this.src[this.i] || '')) ? ESCAPES[c] : c === quote ? quote : c;
    }

    readString(q) {
      const start = this.i, startLine = this.line;
      this.i++;
      let out = '';
      while (this.i < this.src.length && this.src[this.i] !== q) {
        if (this.src[this.i] === '\\') { out += this.readEscape(q); continue; }
        if (this.src[this.i] === '\n') this.fail('Unterminated string literal');
        out += this.src[this.i++];
      }
      if (this.src[this.i] !== q) this.fail('Unterminated string literal');
      this.i++;
      return this.push('string', out, start, startLine);
    }

    /** Skip over a nested quoted region inside a template expression. */
    skipQuoted(q) {
      this.i++;
      while (this.i < this.src.length && this.src[this.i] !== q) {
        if (this.src[this.i] === '\\') this.i++;
        else if (q === '`' && this.src[this.i] === '$' && this.src[this.i + 1] === '{') { this.i += 2; this.skipBraces(); continue; }
        if (this.src[this.i] === '\n') { this.line++; this.lineStart = this.i + 1; }
        this.i++;
      }
      this.i++;
    }

    skipBraces() {
      let depth = 1;
      while (this.i < this.src.length && depth > 0) {
        const c = this.src[this.i];
        if (c === '"' || c === "'" || c === '`') { this.skipQuoted(c); continue; }
        if (c === '{') depth++;
        else if (c === '}') { depth--; if (!depth) break; }
        else if (c === '\n') { this.line++; this.lineStart = this.i + 1; }
        this.i++;
      }
      if (this.src[this.i] !== '}') this.fail('Unterminated template expression');
    }

    readTemplate() {
      const start = this.i, startLine = this.line;
      this.i++;
      const quasis = [], exprs = [];
      let cur = '';
      while (this.i < this.src.length && this.src[this.i] !== '`') {
        if (this.src[this.i] === '\\') { cur += this.readEscape('`'); continue; }
        if (this.src[this.i] === '$' && this.src[this.i + 1] === '{') {
          quasis.push(cur); cur = '';
          this.i += 2;
          const eStart = this.i, eLine = this.line;
          this.skipBraces();
          exprs.push({ src: this.src.slice(eStart, this.i), line: eLine, offset: eStart + this.o.offset });
          this.i++;
          continue;
        }
        if (this.src[this.i] === '\n') { this.line++; this.lineStart = this.i + 1; }
        cur += this.src[this.i++];
      }
      if (this.src[this.i] !== '`') this.fail('Unterminated template literal');
      this.i++;
      quasis.push(cur);
      return this.push('template', { quasis, exprs }, start, startLine);
    }
  }

  return LexerStrings;
});
