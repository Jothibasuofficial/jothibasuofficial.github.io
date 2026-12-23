/** Colouring a query. */
JB.module('pg.mongoArchitect.parts.QueryEditorHighlight', (JB) => {
  const { esc } = JB.require('dom');
  const { tokenize } = JB.require('pg.mongoArchitect.literal');

  const KEYWORDS = new Set(['db', 'true', 'false', 'null', 'undefined', 'new']);

  /** Tokens -> highlighted HTML; `errPos` wraps the offending token in <mark>. */
  function highlight(src, errPos) {
    const toks = tokenize(src);
    const sig = toks.map((t, i) => i).filter((i) => toks[i].type !== 'ws' && toks[i].type !== 'comment');
    const nextSig = (i) => { const k = sig.indexOf(i); return k >= 0 && k + 1 < sig.length ? toks[sig[k + 1]] : null; };
    const prevSig = (i) => { const k = sig.indexOf(i); return k > 0 ? toks[sig[k - 1]] : null; };
    let marked = errPos == null || errPos < 0;
    let html = toks.map((t, i) => {
      const text = src.slice(t.start, t.end);
      let cls = '';
      const nx = nextSig(i), pv = prevSig(i);
      if (t.type === 'comment') cls = 'cmt';
      else if (t.type === 'string') cls = nx && nx.value === ':' ? 'key' : /^\$/.test(t.value) ? 'op' : 'str';
      else if (t.type === 'number') cls = 'num';
      else if (t.type === 'regex') cls = 're';
      else if (t.type === 'ident') {
        if (/^\$/.test(t.value)) cls = 'op';
        else if (nx && nx.value === ':') cls = 'key';
        else if (KEYWORDS.has(t.value)) cls = 'kw';
        else if (pv && pv.value === '.' && nx && nx.value === '(') cls = 'fn';
        else if (nx && nx.value === '(') cls = 'call';
        else if (pv && pv.value === '.') cls = 'coll';
      } else if (t.type === 'punct') cls = 'pun';
      else if (t.type === 'unknown') cls = 'bad';
      let out = cls ? '<span class="tk-' + cls + '">' + esc(text) + '</span>' : esc(text);
      if (!marked && t.type !== 'ws' && errPos >= t.start && errPos < t.end) { out = '<mark class="ma-err">' + out + '</mark>'; marked = true; }
      return out;
    }).join('');
    if (!marked) html += '<mark class="ma-err ma-err-eof"> </mark>';
    return html + '\n';
  }

  return { highlight };
});
