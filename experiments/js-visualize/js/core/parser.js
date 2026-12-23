/**
 * Parser: a recursive-descent parser for the teaching subset of JavaScript the
 * visualizer executes (variables, functions, arrows, closures, objects, arrays,
 * loops, try/catch, template literals, promises, async/await, optional chaining).
 *
 * Produces a small ESTree-like AST where every node carries `line`, `endLine`,
 * `start` and `end` (source offsets) so the UI can highlight the running line and
 * quote the exact code being evaluated. Unsupported syntax fails with a clear
 * SyntaxError instead of being silently mis-executed. Pure and DOM-free.
 */
JB.module('pg.jsVisualize.parser', (JB) => {
  const { UNSUPPORTED } = JB.require('pg.jsVisualize.parts.ParserKit');
  const ParserDeclarations = JB.require('pg.jsVisualize.parts.ParserDeclarations');

  class Parser extends ParserDeclarations {
    /* ---------- program & statements ---------- */
    parseProgram() {
      const start = this.tok;
      const body = [];
      while (this.tok.type !== 'eof') body.push(this.statement());
      return { type: 'Program', body, line: start.line, endLine: this.prev.line, start: 0, end: this.src.length };
    }

    statement() {
      const t = this.tok;
      if (t.type === 'punc') {
        if (t.value === '{') return this.block();
        if (t.value === ';') { this.next(); return this.node('Empty', t, {}); }
      }
      if (t.type === 'keyword') {
        switch (t.value) {
          case 'var': case 'const': return this.varStatement();
          case 'let': if (this.isName(this.peek(1)) || this.isP('[', this.peek(1)) || this.isP('{', this.peek(1))) return this.varStatement(); break;
          case 'function': return this.functionDecl(false);
          case 'async': if (this.isK('function', this.peek(1)) && !this.peek(1).nl) { this.next(); return this.functionDecl(true, t); } break;
          case 'if': return this.ifStatement();
          case 'for': return this.forStatement();
          case 'while': return this.whileStatement();
          case 'do': return this.doWhile();
          case 'return': return this.returnStatement();
          case 'break': case 'continue': {
            this.next();
            if (this.isName() && !this.tok.nl) this.fail('Labels are not supported in this visualizer');
            this.semicolon();
            return this.node(t.value === 'break' ? 'Break' : 'Continue', t, {});
          }
          case 'throw': {
            this.next();
            if (this.tok.nl) this.fail('Illegal newline after throw');
            const arg = this.expression();
            this.semicolon();
            return this.node('Throw', t, { arg });
          }
          case 'try': return this.tryStatement();
          default: if (UNSUPPORTED[t.value]) this.unexpected();
        }
      }
      const expr = this.expression();
      this.semicolon();
      return this.node('ExprStmt', t, { expr });
    }
  }

  /** Parse a whole program. Throws JSError('SyntaxError') with line/col on failure. */
  function parse(src) { return new Parser(String(src == null ? '' : src)).parseProgram(); }

  return { parse, Parser };
});
