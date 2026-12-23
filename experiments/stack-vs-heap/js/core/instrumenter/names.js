/** Names and brackets in a statement. */
JB.module('pg.stackVsHeap.parts.InstrumenterNames', (JB) => {
  const { tokenize, isSignificant } = JB.require('pg.stackVsHeap.lexer');
  const { IDENT_RE } = JB.require('pg.stackVsHeap.parts.InstrumenterKit');

  const OPEN = { '(': 1, '[': 1, '{': 1 }, CLOSE = { ')': 1, ']': 1, '}': 1 };

  /** Per-line analysis: significant tokens, bracket delta, running minimum and multi-line reach. */
  function analyse(source) {
    const lines = source.split('\n');
    const info = lines.map((text, i) => ({ n: i + 1, text, sig: [], delta: 0, min: 0, reach: i + 1 }));
    tokenize(source).forEach((t) => {
      const L = info[t.line - 1];
      if (!L) return;
      const span = t.type === 'newline' ? 0 : t.value.split('\n').length - 1;
      if (span) L.reach = Math.max(L.reach, t.line + span);
      if (!isSignificant(t)) return;
      L.sig.push(t);
      if (t.type === 'punct') {
        if (OPEN[t.value]) L.delta++;
        else if (CLOSE[t.value]) { L.delta--; L.min = Math.min(L.min, L.delta); }
      }
    });
    return { lines, info };
  }

  /** Identifiers bound by a declaration / parameter pattern (handles destructuring, defaults, rest). */
  function patternNames(toks) {
    const names = [];
    let depth = 0, skipDepth = -1;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i], v = t.value;
      if (t.type === 'punct') {
        if (OPEN[v]) depth++;
        else if (CLOSE[v]) { depth--; if (skipDepth > depth) skipDepth = -1; }
        else if (v === '=' && skipDepth < 0) skipDepth = depth;          // default value: skip until , or close
        else if (v === ',' && skipDepth === depth) skipDepth = -1;
        continue;
      }
      if (skipDepth >= 0) continue;
      if (t.type === 'ident' || (t.type === 'keyword' && /^(async|get|set|static|of)$/.test(v))) {
        const next = toks[i + 1];
        if (next && next.value === ':') continue;                          // `{ key: binding }`: key is not a binding
        if (IDENT_RE.test(v)) names.push(v);
      }
    }
    return names;
  }

  /** Split comma-separated, top-level segments of a token list. */
  function segments(toks) {
    const out = [[]];
    let depth = 0;
    toks.forEach((t) => {
      if (t.type === 'punct' && OPEN[t.value]) depth++;
      if (t.type === 'punct' && CLOSE[t.value]) depth--;
      if (depth === 0 && t.value === ',') out.push([]); else out[out.length - 1].push(t);
    });
    return out.filter((s) => s.length);
  }

  /** Names declared by `let|const|var a = 1, { b, c: d } = o`. */
  function declaredNames(sig) {
    const rest = sig.slice(1);
    const end = rest.findIndex((t) => t.value === ';');
    return segments(end < 0 ? rest : rest.slice(0, end)).flatMap((seg) => {
      let depth = 0, eq = seg.length;
      for (let i = 0; i < seg.length; i++) {
        const v = seg[i].value;
        if (OPEN[v]) depth++; else if (CLOSE[v]) depth--;
        else if (v === '=' && depth === 0) { eq = i; break; }
      }
      return patternNames(seg.slice(0, eq));
    });
  }

  /** Index of the token that closes the bracket opened at `i`. */
  function matching(sig, i) {
    let depth = 0;
    for (let k = i; k < sig.length; k++) {
      if (OPEN[sig[k].value]) depth++;
      else if (CLOSE[sig[k].value] && --depth === 0) return k;
    }
    return -1;
  }

  return { analyse, patternNames, declaredNames, matching };
});
