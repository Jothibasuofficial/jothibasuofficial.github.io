/** Reading tokens one by one. */
JB.module('pg.mongoArchitect.parts.LiteralReader', (JB) => {
  const { ParseError, tokenize } = JB.require('pg.mongoArchitect.parts.LiteralTokens');

  /** Cursor over the significant tokens (whitespace and comments dropped). */
  class Reader {
    constructor(src) { this.src = src; this.t = tokenize(src).filter((t) => t.type !== 'ws' && t.type !== 'comment'); this.i = 0; }
    peek(o) { return this.t[this.i + (o || 0)] || null; }
    next() { return this.t[this.i++] || null; }
    eof() { return this.i >= this.t.length; }
    is(type, value, o) { const t = this.peek(o); return !!t && t.type === type && (value === undefined || t.value === value); }
    end() { return this.src.length; }
    fail(msg, tok) { throw new ParseError(msg, tok ? tok.start : this.end()); }
    expect(type, value, what) {
      const t = this.next();
      if (!t || t.type !== type || (value !== undefined && t.value !== value)) this.fail('Expected ' + (what || '"' + value + '"') + (t ? ' but found "' + describe(t) + '"' : ' but the query ended'), t);
      return t;
    }
  }
  const describe = (t) => (t.type === 'string' ? t.raw : String(t.raw != null ? t.raw : t.value)).slice(0, 24);

  return { Reader, describe };
});
