/** Prefix and postfix operators. */
JB.module('pg.jsVisualize.parts.ParserUnary', (JB) => {
  const ParserPrimary = JB.require('pg.jsVisualize.parts.ParserPrimary');

  class ParserUnary extends ParserPrimary {
    unary(nameHint) {
      const t = this.tok;
      if (t.type === 'punc' && (t.value === '!' || t.value === '-' || t.value === '+' || t.value === '~')) {
        this.next();
        return this.node('Unary', t, { op: t.value, arg: this.unary() });
      }
      if (t.type === 'keyword' && (t.value === 'typeof' || t.value === 'void' || t.value === 'delete')) {
        this.next();
        return this.node('Unary', t, { op: t.value, arg: this.unary() });
      }
      if (this.isP('++') || this.isP('--')) {
        this.next();
        const arg = this.unary();
        if (arg.type !== 'Ident' && arg.type !== 'Member') this.fail('Invalid left-hand side expression in prefix operation');
        return this.node('Update', t, { op: t.value, prefix: true, arg });
      }
      if (this.isK('await')) {
        if (!this.fnCtx.async) this.fail('await is only valid in async functions and the top level bodies of modules');
        this.next();
        return this.node('Await', t, { arg: this.unary() });
      }
      return this.postfix(nameHint);
    }

    postfix(nameHint) {
      const t = this.tok;
      const expr = this.callMember(nameHint);
      if ((this.isP('++') || this.isP('--')) && !this.tok.nl) {
        if (expr.type !== 'Ident' && expr.type !== 'Member') this.fail('Invalid left-hand side expression in postfix operation');
        const op = this.next().value;
        return this.node('Update', t, { op, prefix: false, arg: expr });
      }
      return expr;
    }
  }

  return ParserUnary;
});
