/** Moving over the tokens. */
JB.module('pg.jsVisualize.parts.ParserCursor', (JB) => {
  const { tokenize, JSError } = JB.require('pg.jsVisualize.lexer');
  const { UNSUPPORTED } = JB.require('pg.jsVisualize.parts.ParserKit');

  class ParserCursor {
    constructor(src, opts) {
      this.src = src;
      const o = opts || {};
      this.toks = tokenize(src, { line: o.line || 1, offset: o.offset || 0 });
      this.i = 0;
      this.ctx = [{ fn: false, async: false }];
    }

    /* ---------- token helpers ---------- */
    get tok() { return this.toks[this.i]; }
    peek(n) { return this.toks[Math.min(this.i + (n || 0), this.toks.length - 1)]; }
    get prev() { return this.toks[this.i - 1] || this.toks[0]; }
    next() { const t = this.toks[this.i]; if (t.type !== 'eof') this.i++; return t; }
    isP(v, t) { t = t || this.tok; return t.type === 'punc' && t.value === v; }
    isK(v, t) { t = t || this.tok; return t.type === 'keyword' && t.value === v; }
    isName(t) { t = t || this.tok; return t.type === 'name' || (t.type === 'keyword' && (t.value === 'of' || t.value === 'async' || t.value === 'let')); }
    eatP(v) { if (this.isP(v)) { this.next(); return true; } return false; }
    fail(msg, t) { t = t || this.tok; throw new JSError('SyntaxError', msg, t.line, t.col); }
    unexpected(t) {
      t = t || this.tok;
      if (t.type === 'eof') this.fail('Unexpected end of input');
      if (t.type === 'keyword' && UNSUPPORTED[t.value]) this.fail(UNSUPPORTED[t.value], t);
      if (t.type === 'punc' && t.value === '/') this.fail('Regular expressions are not supported in this visualizer', t);
      this.fail('Unexpected token \'' + (t.type === 'string' ? JSON.stringify(t.value) : t.type === 'template' ? '`' : t.value) + '\'', t);
    }
    expectP(v) { if (!this.isP(v)) this.unexpected(); return this.next(); }
    ident() {
      const t = this.tok;
      if (!this.isName(t)) {
        if (this.isP('[') || this.isP('{')) this.fail('Destructuring is not supported in this visualizer yet');
        this.unexpected();
      }
      this.next();
      return t.value;
    }
    /** Automatic semicolon insertion: `;`, `}`, end of input or a line break end a statement. */
    semicolon() {
      if (this.eatP(';')) return;
      if (this.isP('}') || this.tok.type === 'eof' || this.tok.nl) return;
      this.unexpected();
    }
    node(type, startTok, props) {
      const end = this.prev;
      return Object.assign({ type, line: startTok.line, endLine: Math.max(startTok.line, end.line), start: startTok.start, end: Math.max(end.end, startTok.end) }, props);
    }
    get fnCtx() { return this.ctx[this.ctx.length - 1]; }
  }

  return ParserCursor;
});
