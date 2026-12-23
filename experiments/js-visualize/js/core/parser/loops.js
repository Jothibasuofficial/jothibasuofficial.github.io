/** Loops. */
JB.module('pg.jsVisualize.parts.ParserLoops', (JB) => {
  const ParserExpressions = JB.require('pg.jsVisualize.parts.ParserExpressions');

  class ParserLoops extends ParserExpressions {
    forStatement() {
      const t = this.next();
      if (this.isK('await')) this.fail('for await is not supported in this visualizer');
      this.expectP('(');
      let init = null;
      if (this.isK('var') || this.isK('let') || this.isK('const')) {
        const kt = this.next();
        if ((this.isK('of', this.peek(1)) || this.isK('in', this.peek(1))) && this.isName()) {
          const name = this.ident();
          const isOf = this.next().value === 'of';
          const right = isOf ? this.assign() : this.expression();
          this.expectP(')');
          const body = this.loopBody();
          return this.node(isOf ? 'ForOf' : 'ForIn', t, { kind: kt.value, name, right, body });
        }
        init = this.varDeclarations(kt.value, kt, false);
      } else if (!this.isP(';')) {
        const it = this.tok;
        init = this.node('ExprStmt', it, { expr: this.expression() });
      }
      this.expectP(';');
      const test = this.isP(';') ? null : this.expression();
      this.expectP(';');
      const update = this.isP(')') ? null : this.expression();
      this.expectP(')');
      const body = this.loopBody();
      return this.node('For', t, { init, test, update, body });
    }

    loopBody() {
      const n = this.statement();
      if (n.type === 'VarDecl' && n.kind !== 'var') this.fail('Lexical declaration cannot appear in a single-statement context');
      return n;
    }

    whileStatement() {
      const t = this.next();
      this.expectP('(');
      const test = this.expression();
      this.expectP(')');
      return this.node('While', t, { test, body: this.loopBody() });
    }

    doWhile() {
      const t = this.next();
      const body = this.loopBody();
      if (!this.isK('while')) this.unexpected();
      this.next();
      this.expectP('(');
      const test = this.expression();
      this.expectP(')');
      this.eatP(';');
      return this.node('DoWhile', t, { test, body });
    }
  }

  return ParserLoops;
});
