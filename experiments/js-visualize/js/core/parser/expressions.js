/** Expressions, from loosest to tightest binding. */
JB.module('pg.jsVisualize.parts.ParserExpressions', (JB) => {
  const ParserUnary = JB.require('pg.jsVisualize.parts.ParserUnary');

  const BIN_PREC = {
    '??': 1, '||': 2, '&&': 3, '|': 4, '^': 5, '&': 6,
    '==': 7, '!=': 7, '===': 7, '!==': 7,
    '<': 8, '>': 8, '<=': 8, '>=': 8, instanceof: 8, in: 8,
    '<<': 9, '>>': 9, '>>>': 9, '+': 10, '-': 10, '*': 11, '/': 11, '%': 11, '**': 12,
  };
  const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=']);

  class ParserExpressions extends ParserUnary {
    /* ---------- expressions ---------- */
    expression() {
      const t = this.tok;
      const first = this.assign();
      if (!this.isP(',')) return first;
      const exprs = [first];
      while (this.eatP(',')) exprs.push(this.assign());
      return this.node('Sequence', t, { exprs });
    }

    assign(o) {
      const nameHint = o && o.nameHint;
      const arrow = this.arrowAhead();
      if (arrow) return this.arrow(arrow.async, nameHint);
      const t = this.tok;
      const left = this.conditional(nameHint);
      if (this.tok.type === 'punc' && ASSIGN_OPS.has(this.tok.value)) {
        if (left.type !== 'Ident' && left.type !== 'Member') this.fail('Invalid left-hand side in assignment');
        const op = this.next().value;
        const value = this.assign({ nameHint: left.type === 'Ident' ? left.name : null });
        return this.node('Assign', t, { op, target: left, value });
      }
      return left;
    }

    conditional(nameHint) {
      const t = this.tok;
      const test = this.binary(0, nameHint);
      if (!this.eatP('?')) return test;
      const cons = this.assign();
      this.expectP(':');
      const alt = this.assign();
      return this.node('Cond', t, { test, cons, alt });
    }

    binary(minPrec, nameHint) {
      const t = this.tok;
      let left = this.unary(nameHint);
      for (;;) {
        const op = this.tok;
        const key = op.type === 'punc' || (op.type === 'keyword' && (op.value === 'instanceof' || op.value === 'in')) ? op.value : null;
        const prec = key != null ? BIN_PREC[key] : undefined;
        if (prec === undefined || prec <= minPrec) break;
        this.next();
        const right = key === '**' ? this.binary(prec - 1) : this.binary(prec);
        const type = key === '&&' || key === '||' || key === '??' ? 'Logical' : 'Binary';
        left = this.node(type, t, { op: key, left, right });
      }
      return left;
    }
  }

  return ParserExpressions;
});
