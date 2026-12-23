/** One token at a time. */
JB.module('pg.jsVisualize.parts.LexerScan', (JB) => {
  const { KEYWORDS } = JB.require('pg.jsVisualize.parts.LexerKit');
  const LexerStrings = JB.require('pg.jsVisualize.parts.LexerStrings');

  const PUNCS = [
    '>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=',
    '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '**', '<<', '>>', '&=', '|=', '^=',
    '{', '}', '(', ')', '[', ']', ';', ',', '<', '>', '+', '-', '*', '/', '%', '=', '!', '?', ':', '.', '&', '|', '^', '~',
  ];
  const ID_START = /[A-Za-z_$\u00C0-\uFFFF]/;
  const ID_PART = /[\w$\u00C0-\uFFFF]/;
  const NUM = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)/;

  class LexerScan extends LexerStrings {
    /** Read the token that starts with `c`. */
          scan(c) {
            if (c === '/' && this.src[this.i + 1] === '/') {
              const start = this.i; const e = this.src.indexOf('\n', this.i); this.i = e < 0 ? this.src.length : e;
              if (this.o.comments) { const keepNl = this.nl; this.push('comment', this.src.slice(start, this.i), start, this.line); this.nl = keepNl; }
              return;
            }
            if (c === '/' && this.src[this.i + 1] === '*') {
              const start = this.i, startLine = this.line; const e = this.src.indexOf('*/', this.i + 2);
              if (e < 0) this.fail('Unterminated comment');
              for (let k = this.i; k < e; k++) if (this.src[k] === '\n') { this.line++; this.lineStart = k + 1; this.nl = true; }
              this.i = e + 2;
              if (this.o.comments) { const keepNl = this.nl; this.push('comment', this.src.slice(start, this.i), start, startLine); this.nl = keepNl; }
              return;
            }
            if (c === '"' || c === "'") { this.readString(c); return; }
            if (c === '`') { this.readTemplate(); return; }
            if (/\d/.test(c) || (c === '.' && /\d/.test(this.src[this.i + 1] || ''))) {
              const m = NUM.exec(this.src.slice(this.i));
              const start = this.i; this.i += m[0].length;
              if (this.src[this.i] === 'n') this.fail('BigInt literals are not supported in this visualizer');
              if (ID_START.test(this.src[this.i] || '')) this.fail('Invalid or unexpected token');
              const raw = m[0].replace(/_/g, '');
              this.push('num', /^0[oO]/.test(raw) ? parseInt(raw.slice(2), 8) : Number(raw), start, this.line, { raw: m[0] });
              return;
            }
            if (ID_START.test(c)) {
              const start = this.i;
              while (this.i < this.src.length && ID_PART.test(this.src[this.i])) this.i++;
              const word = this.src.slice(start, this.i);
              this.push(KEYWORDS.has(word) ? 'keyword' : 'name', word, start, this.line);
              return;
            }
            const p = PUNCS.find((s) => this.src.startsWith(s, this.i));
            if (p) {
              const start = this.i;
              // `a?.5:1` is a conditional, not optional chaining
              if (p === '?.' && /\d/.test(this.src[this.i + 2] || '')) { this.i += 1; this.push('punc', '?', start, this.line); return; }
              this.i += p.length;
              this.push('punc', p, start, this.line);
              return;
            }
            this.fail('Invalid or unexpected token \'' + c + '\'');
          }
  }

  return LexerScan;
});
