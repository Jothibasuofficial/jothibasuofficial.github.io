/** Functions, parameters and blocks. */
JB.module('pg.jsVisualize.parts.ParserFunctions', (JB) => {
  const ParserLiterals = JB.require('pg.jsVisualize.parts.ParserLiterals');

  class ParserFunctions extends ParserLiterals {
    block() {
      const t = this.expectP('{');
      const body = [];
      while (!this.isP('}')) { if (this.tok.type === 'eof') this.unexpected(); body.push(this.statement()); }
      this.next();
      return this.node('Block', t, { body });
    }

    functionDecl(isAsync, asyncTok) {
      const start = asyncTok || this.tok;
      this.next(); // function
      if (this.isP('*')) this.fail('Generators are not supported in this visualizer');
      const name = this.ident();
      return this.functionRest(start, { name, isAsync, isArrow: false, decl: true });
    }

    functionRest(start, o) {
      const params = this.params();
      this.ctx.push({ fn: true, async: !!o.isAsync });
      const body = this.block();
      this.ctx.pop();
      return this.node(o.decl ? 'FunctionDecl' : 'Function', start, { name: o.name || '', params: params.list, rest: params.rest, body, isAsync: !!o.isAsync, isArrow: false, isExpr: false, isMethod: !!o.isMethod });
    }

    params() {
      this.expectP('(');
      const list = []; let rest = null;
      while (!this.isP(')')) {
        if (this.eatP('...')) { rest = this.ident(); break; }
        const pt = this.tok;
        const name = this.ident();
        const def = this.eatP('=') ? this.assign({ nameHint: name }) : null;
        list.push(this.node('Param', pt, { name, def }));
        if (!this.isP(')')) this.expectP(',');
      }
      this.expectP(')');
      return { list, rest };
    }

    /** Index of the `)` matching the `(` at token index `from`. */
    matchParen(from) {
      let depth = 0;
      for (let k = from; k < this.toks.length; k++) {
        const tk = this.toks[k];
        if (tk.type !== 'punc') continue;
        if (tk.value === '(' || tk.value === '[' || tk.value === '{') depth++;
        else if (tk.value === ')' || tk.value === ']' || tk.value === '}') { depth--; if (!depth) return k; }
      }
      return -1;
    }

    arrowAhead() {
      const t = this.tok;
      if (this.isName(t) && this.isP('=>', this.peek(1))) return { async: false };
      if (this.isK('async', t) && !this.peek(1).nl) {
        if (this.isName(this.peek(1)) && this.isP('=>', this.peek(2))) return { async: true };
        if (this.isP('(', this.peek(1))) { const k = this.matchParen(this.i + 1); if (k > 0 && this.isP('=>', this.toks[k + 1])) return { async: true }; }
      }
      if (this.isP('(', t)) { const k = this.matchParen(this.i); if (k > 0 && this.isP('=>', this.toks[k + 1])) return { async: false }; }
      return null;
    }

    arrow(isAsync, nameHint) {
      const start = this.tok;
      if (isAsync) this.next();
      let params;
      if (this.isP('(')) params = this.params();
      else { const pt = this.tok; params = { list: [this.node('Param', pt, { name: this.ident(), def: null })], rest: null }; }
      if (this.tok.nl) this.fail('Unexpected line break before =>');
      this.expectP('=>');
      this.ctx.push({ fn: true, async: isAsync });
      let body, isExpr = false;
      if (this.isP('{')) body = this.block();
      else { body = this.assign(); isExpr = true; }
      this.ctx.pop();
      return this.node('Function', start, { name: nameHint || '', inferred: !!nameHint, params: params.list, rest: params.rest, body, isAsync, isArrow: true, isExpr });
    }
  }

  return ParserFunctions;
});
