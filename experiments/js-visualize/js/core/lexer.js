/**
 * Lexer: turns JavaScript source into tokens with line/column positions.
 *
 * Shared by the parser (strict mode: throws a JSError('SyntaxError') with a
 * line number) and the editor's syntax highlighter (tolerant mode: never throws,
 * keeps comments and emits `error` tokens for anything it cannot read).
 * Pure and DOM-free.
 */
JB.module('pg.jsVisualize.lexer', (JB) => {
  const { JSError, KEYWORDS } = JB.require('pg.jsVisualize.parts.LexerKit');
  const LexerScan = JB.require('pg.jsVisualize.parts.LexerScan');

  /** Words that are keywords only in some positions: the parser treats them as names elsewhere. */
  const CONTEXTUAL = new Set(['of', 'async', 'let']);

  /**
   * @param {string} src
   * @param {{ tolerant?: boolean, comments?: boolean, line?: number, offset?: number }} [opts]
   *   line/offset shift positions (used for expressions inside template literals)
   */
  function tokenize(src, opts) { return new Lexer(src, opts).run(); }

  /** One pass over a source text. */
  class Lexer extends LexerScan {
    constructor(src, opts) { super(); this.src = src; this.opts = opts; }

    run() {
      this.o = Object.assign({ tolerant: false, comments: false, line: 1, offset: 0 }, this.opts);
      this.toks = [];
      this.i = 0;
      this.line = this.o.line;
      this.lineStart = 0;
      this.nl = false;

      while (this.i < this.src.length) {
        const c = this.src[this.i];
        if (c === '\n') { this.i++; this.line++; this.lineStart = this.i; this.nl = true; continue; }
        if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '\u00a0' || c === '\ufeff') { this.i++; continue; }
        const saved = { i: this.i, line: this.line, lineStart: this.lineStart };
        try {
          this.scan(c);
        } catch (err) {
          if (!this.o.tolerant || !(err instanceof JSError)) throw err;
          // Tolerant mode: swallow the rest of the line as an error token and keep going
          this.i = saved.i; this.line = saved.line; this.lineStart = saved.lineStart;
          const start = this.i; const e = this.src.indexOf('\n', this.i);
          this.i = e < 0 ? this.src.length : e;
          if (this.i === start) this.i++;
          this.push('error', this.src.slice(start, this.i), start, this.line);
        }
      }
      if (!this.o.tolerant) this.push('eof', null, this.i, this.line);
      return this.toks;
    }
  }

  return { tokenize, JSError, KEYWORDS, CONTEXTUAL };
});
