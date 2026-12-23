/** Finding whole statements. */
JB.module('pg.stackVsHeap.parts.InstrumenterSplit', () => {
  // A line ending in one of these continues on the next line.
  const CONT_END = new Set(['=', '+', '-', '*', '/', '%', '**', ',', '&&', '||', '??', '?', ':', '=>', '.', '?.', '==', '===', '!=', '!==', '<', '>', '<=', '>=',
    '&', '|', '^', '<<', '>>', '>>>', '+=', '-=', '*=', '/=', '%=', '**=', '&&=', '||=', '??=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '!', '~', '...', 'in', 'of', 'instanceof', 'new', 'typeof', 'delete', 'void', 'await']);
  // A line starting with one of these continues the previous line.
  const CONT_START = new Set(['.', '?.', '?', ':', '&&', '||', '??', '=>', ',', '=', '==', '===', '!=', '!==', '*', '/', '%', '**', '<', '>', '<=', '>=', '&', '|', '^', 'instanceof', 'in', 'of']);

  class InstrumenterSplit {
    constructor(source, opts) { this.source = source; this.opts = opts; }

    addChunk(c) { c.id = this.chunks.length; this.chunks.push(c); return c.id; }

    textOf(a, b) { return this.lines.slice(a - 1, b).join('\n'); }

    sigOf(a, b) { return this.info.slice(a - 1, b).flatMap((L) => L.sig); }

    /** Split lines [from, to] into raw lines and statement chunks. */
    split(from, to) {
      const items = [];
      let ln = from;
      const nextSig = (k) => { for (let j = k; j <= to; j++) if (this.info[j - 1].sig.length) return this.info[j - 1]; return null; };
      while (ln <= to) {
        const L = this.info[ln - 1];
        if (!L.sig.length) { const e = Math.min(Math.max(L.reach, ln), to); items.push({ type: 'raw', from: ln, to: e }); ln = e + 1; continue; }
        const first = L.sig[0].value;
        if (L.min < 0 || first === 'else' || first === 'catch' || first === 'finally') { items.push({ type: 'raw', from: ln, to: ln }); ln++; continue; }
        let depth = 0, reach = ln, cur = ln, closed = false;
        const head = first;
        for (; cur <= to; cur++) {
          const C = this.info[cur - 1];
          depth += C.delta;
          reach = Math.max(reach, C.reach);
          if (depth > 0 || cur < reach || !C.sig.length) continue;
          const last = C.sig[C.sig.length - 1];
          if (CONT_END.has(last.value) && !(last.value === '++' || last.value === '--')) continue;
          if ((head === 'if' || head === 'for' || head === 'while' || head === 'with') && last.value === ')' && cur === ln) continue; // braceless body
          if (head === 'do' && last.value === 'do') continue;
          const N = nextSig(cur + 1);
          if (N) {
            const nf = N.sig[0].value;
            if (CONT_START.has(nf) || nf === 'else' || nf === 'catch' || nf === 'finally') continue;
            if (nf === 'while' && head === 'do') continue;
            if (nf === '{' && (last.value === ')' || last.value === '=>' || /^(else|do|try|finally)$/.test(last.value))) continue;
            if ((nf === '(' || nf === '[' || N.sig[0].type === 'template') && !/^[;}]$/.test(last.value)) continue;
          }
          closed = true;
          break;
        }
        const end = Math.min(Math.max(cur, reach), to);
        items.push({ type: closed ? 'chunk' : 'open', from: ln, to: end });
        ln = end + 1;
      }
      return items;
    }

    lineOffset(n) { return this.offsets[n - 1]; }
  }

  return InstrumenterSplit;
});
