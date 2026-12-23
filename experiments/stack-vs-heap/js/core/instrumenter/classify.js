/** What kind of statement it is. */
JB.module('pg.stackVsHeap.parts.InstrumenterClassify', (JB) => {
  const { patternNames, declaredNames, matching } = JB.require('pg.stackVsHeap.parts.InstrumenterNames');
  const InstrumenterSplit = JB.require('pg.stackVsHeap.parts.InstrumenterSplit');

  const CONTROL = new Set(['if', 'for', 'while', 'do', 'try']);
  const DECL = new Set(['let', 'const', 'var']);

  class InstrumenterClassify extends InstrumenterSplit {
    /** Classify a chunk from its significant tokens. */
    classify(it) {
      const sig = this.sigOf(it.from, it.to);
      const firstLine = this.info[it.from - 1].sig, lastLine = this.info[it.to - 1].sig;
      const multi = it.to > it.from;
      const opensBlock = firstLine.length && firstLine[firstLine.length - 1].value === '{';
      const closesBlock = lastLine.length && lastLine[0].value === '}';
      const bareClose = closesBlock && lastLine.length <= 2 && (lastLine.length === 1 || lastLine[1].value === ';');
      const v0 = sig[0].value;
      const base = { sig, multi, line: it.from, endLine: it.to };

      if (v0 === 'async' && sig[1] && sig[1].value === 'function') {
        const n = sig[2] && sig[2].value === '*' ? sig[3] : sig[2];
        return Object.assign(base, { kind: 'fnOpaque', name: n && n.type === 'ident' ? n.value : null });
      }
      if (v0 === 'function') {
        if (sig[1] && sig[1].value === '*') return Object.assign(base, { kind: 'fnOpaque', name: sig[2] && sig[2].value });
        const name = sig[1] && sig[1].type === 'ident' ? sig[1].value : null;
        const p = sig.findIndex((t) => t.value === '(');
        const pe = p >= 0 ? matching(sig, p) : -1;
        const params = pe > p ? patternNames(sig.slice(p + 1, pe)) : [];
        if (name && this.deep && multi && opensBlock && bareClose) return Object.assign(base, { kind: 'fnDecl', name, params });
        return Object.assign(base, { kind: 'fnOpaque', name });
      }
      if (v0 === 'class') return Object.assign(base, { kind: 'stmt', declares: sig[1] && sig[1].type === 'ident' ? [sig[1].value] : [], declKind: 'class' });
      if (DECL.has(v0)) {
        const declares = declaredNames(sig);
        const name = sig[1] && sig[1].type === 'ident' ? sig[1].value : null;
        // const f = function (a) {   |   const f = (a, b) => {   |   const f = a => {
        if (name && sig[2] && sig[2].value === '=' && this.deep && multi && opensBlock && bareClose) {
          const r = sig.slice(3);
          const firstLineCount = firstLine.length;
          const fl = firstLine.slice(3);
          let params = null;
          if (r[0] && r[0].value === 'function' && !(r[1] && r[1].value === '*')) {
            const p = fl.findIndex((t) => t.value === '(');
            const pe = p >= 0 ? matching(fl, p) : -1;
            if (pe > p && fl[pe + 1] && fl[pe + 1].value === '{' && pe + 2 === fl.length) params = patternNames(fl.slice(p + 1, pe));
          } else if (fl.length >= 3 && fl[fl.length - 2].value === '=>') {
            if (fl[0].value === '(' && matching(fl, 0) === fl.length - 3) params = patternNames(fl.slice(1, fl.length - 3));
            else if (fl.length === 3 && fl[0].type === 'ident') params = [fl[0].value];
          }
          if (params && firstLineCount) return Object.assign(base, { kind: 'fnVar', name, params, declares, declKind: v0 });
        }
        return Object.assign(base, { kind: 'stmt', declares, declKind: v0 });
      }
      if (this.deep && CONTROL.has(v0) && multi && opensBlock && closesBlock) return Object.assign(base, { kind: 'control' });
      if (v0 === 'return') return Object.assign(base, { kind: 'return' });
      return Object.assign(base, { kind: 'stmt', declares: [] });
    }
  }

  return InstrumenterClassify;
});
