/**
 * Tokenizer + parser for mongo-shell literals: relaxed JSON with unquoted keys,
 * single or double quotes, trailing commas, comments, /regex/flags and helper
 * calls such as ISODate("..."), ObjectId("...") and NumberLong(5).
 *
 * Pure and DOM-free. The same token stream drives the editor's syntax
 * highlighting (ui/query-editor.js), so what is coloured is what is parsed.
 */
JB.module('pg.mongoArchitect.literal', (JB) => {
  const { describe, Reader } = JB.require('pg.mongoArchitect.parts.LiteralReader');
  const { parseValue, Special } = JB.require('pg.mongoArchitect.parts.LiteralValues');
  const { ParseError, tokenize } = JB.require('pg.mongoArchitect.parts.LiteralTokens');

  /** Parse one complete literal, e.g. parse('{ a: 1, b: [2, "x"] }'). */
  function parse(src) {
    const r = new Reader(src);
    const v = parseValue(r);
    if (!r.eof()) r.fail('Unexpected "' + describe(r.peek()) + '" after the value', r.peek());
    return v;
  }

  /** 1-based line/column of a character offset (for friendly error messages). */
  function lineCol(src, pos) {
    const p = Math.max(0, Math.min(pos < 0 ? src.length : pos, src.length));
    const before = src.slice(0, p).split('\n');
    return { line: before.length, col: before[before.length - 1].length + 1 };
  }

  return { tokenize, parse, parseValue, Reader, ParseError, Special, lineCol };
});
