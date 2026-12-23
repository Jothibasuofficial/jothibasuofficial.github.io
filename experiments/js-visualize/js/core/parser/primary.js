/** Names, literals and member access. */
JB.module('pg.jsVisualize.parts.ParserPrimary', (JB) => {
  const ParserFunctions = JB.require('pg.jsVisualize.parts.ParserFunctions');

  class ParserPrimary extends ParserFunctions {
    callMember(nameHint) {
      const t = this.tok;
      let expr;
      if (this.isK('new')) {
        this.next();
        if (this.isP('.')) this.fail('new.target is not supported in this visualizer');
        // `new` binds to a member expression without calls: new a.b.C(args)
        let callee = this.primary();
        for (;;) {
          if (this.eatP('.')) callee = this.node('Member', t, { object: callee, prop: this.propName(), computed: null, optional: false });
          else if (this.isP('[')) { this.next(); const c = this.expression(); this.expectP(']'); callee = this.node('Member', t, { object: callee, prop: null, computed: c, optional: false }); }
          else break;
        }
        const args = this.isP('(') ? this.args() : [];
        expr = this.node('New', t, { callee, args });
      } else {
        expr = this.primary(nameHint);
      }
      let optional = false;
      for (;;) {
        if (this.isP('.')) { this.next(); expr = this.node('Member', t, { object: expr, prop: this.propName(), computed: null, optional: false }); }
        else if (this.isP('?.')) {
          this.next(); optional = true;
          if (this.isP('(')) expr = this.node('Call', t, { callee: expr, args: this.args(), optional: true });
          else if (this.isP('[')) { this.next(); const c = this.expression(); this.expectP(']'); expr = this.node('Member', t, { object: expr, prop: null, computed: c, optional: true }); }
          else expr = this.node('Member', t, { object: expr, prop: this.propName(), computed: null, optional: true });
        } else if (this.isP('[')) { this.next(); const c = this.expression(); this.expectP(']'); expr = this.node('Member', t, { object: expr, prop: null, computed: c, optional: false }); }
        else if (this.isP('(')) expr = this.node('Call', t, { callee: expr, args: this.args(), optional: false });
        else if (this.tok.type === 'template') this.fail('Tagged templates are not supported in this visualizer');
        else break;
      }
      return optional ? this.node('Chain', t, { expr }) : expr;
    }

    primary(nameHint) {
      const t = this.tok;
      switch (t.type) {
        case 'num': case 'string': this.next(); return this.node('Literal', t, { value: t.value });
        case 'template': {
          this.next();
          const exprs = t.value.exprs.map((e) => {
            const p = new this.constructor(e.src, { line: e.line, offset: e.offset });
            p.ctx = this.ctx;
            const n = p.expression();
            if (p.tok.type !== 'eof') p.unexpected();
            return n;
          });
          return this.node('Template', t, { quasis: t.value.quasis, exprs });
        }
        case 'name': this.next(); return this.node('Ident', t, { name: t.value });
        case 'keyword':
          switch (t.value) {
            case 'true': case 'false': this.next(); return this.node('Literal', t, { value: t.value === 'true' });
            case 'null': this.next(); return this.node('Literal', t, { value: null });
            case 'this': this.next(); return this.node('This', t, {});
            case 'function': {
              this.next();
              if (this.isP('*')) this.fail('Generators are not supported in this visualizer');
              const name = this.isName() ? this.ident() : '';
              const fn = this.functionRest(t, { name: name || nameHint, isAsync: false });
              fn.inferred = !name && !!nameHint;
              return fn;
            }
            case 'async':
              if (this.isK('function', this.peek(1)) && !this.peek(1).nl) {
                this.next(); this.next();
                const name = this.isName() ? this.ident() : '';
                const fn = this.functionRest(t, { name: name || nameHint, isAsync: true });
                fn.inferred = !name && !!nameHint;
                return fn;
              }
              this.next(); return this.node('Ident', t, { name: 'async' });
            case 'of': case 'let': this.next(); return this.node('Ident', t, { name: t.value });
            default: this.unexpected();
          }
          break;
        case 'punc':
          if (t.value === '(') {
            this.next();
            const e = this.expression();
            this.expectP(')');
            e.parens = true;
            return e;
          }
          if (t.value === '[') return this.arrayLit();
          if (t.value === '{') return this.objectLit();
          this.unexpected();
          break;
        default: this.unexpected();
      }
    }
  }

  return ParserPrimary;
});
