/** Declarations and simple statements. */
JB.module('pg.jsVisualize.parts.ParserDeclarations', (JB) => {
  const ParserLoops = JB.require('pg.jsVisualize.parts.ParserLoops');

  class ParserDeclarations extends ParserLoops {
    varDeclarations(kind, startTok, allowNoInit) {
      const decls = [];
      do {
        const dt = this.tok;
        const name = this.ident();
        let init = null;
        if (this.eatP('=')) init = this.assign({ nameHint: name });
        else if (kind === 'const' && !allowNoInit) this.fail('Missing initializer in const declaration');
        decls.push(this.node('Declarator', dt, { name, init }));
      } while (this.eatP(','));
      return this.node('VarDecl', startTok, { kind, decls });
    }

    varStatement() {
      const t = this.next();
      const n = this.varDeclarations(t.value, t, false);
      this.semicolon();
      n.end = this.prev.end;
      return n;
    }

    ifStatement() {
      const t = this.next();
      this.expectP('(');
      const test = this.expression();
      this.expectP(')');
      const cons = this.statement();
      let alt = null;
      if (this.isK('else')) { this.next(); alt = this.statement(); }
      return this.node('If', t, { test, cons, alt });
    }

    returnStatement() {
      const t = this.next();
      if (!this.fnCtx.fn) this.fail('Illegal return statement', t);
      let arg = null;
      if (!this.isP(';') && !this.isP('}') && this.tok.type !== 'eof' && !this.tok.nl) arg = this.expression();
      this.semicolon();
      return this.node('Return', t, { arg });
    }

    tryStatement() {
      const t = this.next();
      const block = this.block();
      let param = null, handler = null, finalizer = null;
      if (this.isK('catch')) {
        this.next();
        if (this.eatP('(')) { param = this.ident(); this.expectP(')'); }
        handler = this.block();
      }
      if (this.isK('finally')) { this.next(); finalizer = this.block(); }
      if (!handler && !finalizer) this.fail('Missing catch or finally after try');
      return this.node('Try', t, { block, param, handler, finalizer });
    }
  }

  return ParserDeclarations;
});
