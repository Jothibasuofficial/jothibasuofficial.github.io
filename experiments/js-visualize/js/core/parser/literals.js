/** Array and object literals, arguments. */
JB.module('pg.jsVisualize.parts.ParserLiterals', (JB) => {
  const ParserCursor = JB.require('pg.jsVisualize.parts.ParserCursor');

  class ParserLiterals extends ParserCursor {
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

  return ParserLiterals;
});
