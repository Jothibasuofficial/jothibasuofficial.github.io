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
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.parser', function (JB) {
    const { tokenize, JSError } = JB.require('pg.jsVisualize.lexer');

    const BIN_PREC = {
      '??': 1, '||': 2, '&&': 3, '|': 4, '^': 5, '&': 6,
      '==': 7, '!=': 7, '===': 7, '!==': 7,
      '<': 8, '>': 8, '<=': 8, '>=': 8, instanceof: 8, in: 8,
      '<<': 9, '>>': 9, '>>>': 9, '+': 10, '-': 10, '*': 11, '/': 11, '%': 11, '**': 12,
    };
    const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=']);
    const UNSUPPORTED = {
      switch: '`switch` is not supported in this visualizer yet: use if / else',
      class: 'Classes are not supported in this visualizer yet: use functions and objects',
      import: 'Modules (import/export) are not supported in this visualizer',
      export: 'Modules (import/export) are not supported in this visualizer',
      yield: 'Generators are not supported in this visualizer',
      with: '`with` is not allowed in strict mode code',
      super: '`super` is not supported in this visualizer',
      debugger: 'Use the step controls instead of `debugger`',
    };

    class Parser {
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

      block() {
        const t = this.expectP('{');
        const body = [];
        while (!this.isP('}')) { if (this.tok.type === 'eof') this.unexpected(); body.push(this.statement()); }
        this.next();
        return this.node('Block', t, { body });
      }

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

      /* ---------- expressions ---------- */
      expression() {
        const t = this.tok;
        const first = this.assign();
        if (!this.isP(',')) return first;
        const exprs = [first];
        while (this.eatP(',')) exprs.push(this.assign());
        return this.node('Sequence', t, { exprs });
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

      args() {
        this.expectP('(');
        const list = [];
        while (!this.isP(')')) {
          const at = this.tok;
          if (this.eatP('...')) list.push(this.node('Spread', at, { arg: this.assign() }));
          else list.push(this.assign());
          if (!this.isP(')')) this.expectP(',');
        }
        this.expectP(')');
        return list;
      }

      propName() {
        const t = this.tok;
        if (t.type === 'name' || t.type === 'keyword') { this.next(); return t.value; }
        this.unexpected();
      }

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
              const p = new Parser(e.src, { line: e.line, offset: e.offset });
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

      arrayLit() {
        const t = this.next();
        const elements = [];
        while (!this.isP(']')) {
          if (this.isP(',')) { this.next(); elements.push(null); continue; }
          const at = this.tok;
          if (this.eatP('...')) elements.push(this.node('Spread', at, { arg: this.assign() }));
          else elements.push(this.assign());
          if (!this.isP(']')) this.expectP(',');
        }
        this.next();
        return this.node('Array', t, { elements });
      }

      objectLit() {
        const t = this.next();
        const props = [];
        while (!this.isP('}')) {
          const pt = this.tok;
          if (this.eatP('...')) { props.push({ kind: 'spread', value: this.assign() }); }
          else {
            let isAsync = false;
            if (this.isK('async') && !this.isP(':', this.peek(1)) && !this.isP('(', this.peek(1)) && !this.isP(',', this.peek(1)) && !this.isP('}', this.peek(1))) { this.next(); isAsync = true; }
            if ((pt.value === 'get' || pt.value === 'set') && pt.type === 'name' && !this.isP(':', this.peek(1)) && !this.isP('(', this.peek(1)) && !this.isP(',', this.peek(1)) && !this.isP('}', this.peek(1))) this.fail('Getters and setters are not supported in this visualizer');
            let key = null, computed = null;
            const kt = this.tok;
            if (this.eatP('[')) { computed = this.assign(); this.expectP(']'); }
            else if (kt.type === 'string') { this.next(); key = kt.value; }
            else if (kt.type === 'num') { this.next(); key = String(kt.value); }
            else key = this.propName();
            if (this.isP('(')) {
              const fn = this.functionRest(kt, { name: key || '', isAsync, isMethod: true });
              props.push({ kind: 'init', key, computed, value: fn });
            } else if (this.eatP(':')) {
              props.push({ kind: 'init', key, computed, value: this.assign({ nameHint: key }) });
            } else {
              if (computed || kt.type !== 'name') this.unexpected();
              props.push({ kind: 'init', key, computed: null, value: this.node('Ident', kt, { name: key }) });
            }
          }
          if (!this.isP('}')) this.expectP(',');
        }
        this.next();
        return this.node('Object', t, { props });
      }
    }

    /** Parse a whole program. Throws JSError('SyntaxError') with line/col on failure. */
    function parse(src) { return new Parser(String(src == null ? '' : src)).parseProgram(); }

    return { parse, Parser };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
