/** Tokens of a query. */
JB.module('pg.mongoArchitect.parts.LiteralTokens', () => {
  class ParseError extends Error {
    constructor(message, pos) { super(message); this.name = 'ParseError'; this.pos = pos == null ? -1 : pos; }
  }

  const PUNCT = '{}[](),.:;';
  const REGEX_BEFORE = new Set(['(', ',', ':', '[', '{', null]);
  const ESCAPES = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };

  /** Split source into tokens { type, value, start, end }. Never throws; bad input becomes 'unknown'. */
  function tokenize(src) {
    const out = [];
    const n = src.length;
    let i = 0;
    let lastSig = null;
    const push = (type, start, value, extra) => {
      const t = Object.assign({ type, value: value === undefined ? src.slice(start, i) : value, start, end: i }, extra);
      out.push(t);
      if (type !== 'ws' && type !== 'comment') lastSig = t;
    };
    while (i < n) {
      const c = src[i];
      const s = i;
      if (/\s/.test(c)) { while (i < n && /\s/.test(src[i])) i++; push('ws', s); continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; push('comment', s); continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; push('comment', s); continue; }
      if (c === '"' || c === "'" || c === '`') {
        i++;
        let v = '';
        while (i < n && src[i] !== c) {
          if (src[i] === '\\' && i + 1 < n) { const e = src[i + 1]; v += ESCAPES[e] != null ? ESCAPES[e] : e; i += 2; } else v += src[i++];
        }
        const closed = i < n;
        if (closed) i++;
        push('string', s, v, { raw: src.slice(s, i), closed });
        continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/.exec(src.slice(i));
        i += m[0].length;
        push('number', s, Number(m[0]), { raw: m[0] });
        continue;
      }
      if (/[A-Za-z_$]/.test(c)) { while (i < n && /[\w$]/.test(src[i])) i++; push('ident', s); continue; }
      if (c === '/' && REGEX_BEFORE.has(lastSig && lastSig.type === 'punct' ? lastSig.value : lastSig ? '?' : null)) {
        i++;
        let inClass = false, body = '';
        while (i < n && src[i] !== '\n') {
          const ch = src[i];
          if (ch === '\\' && i + 1 < n) { body += ch + src[i + 1]; i += 2; continue; }
          if (ch === '[') inClass = true; else if (ch === ']') inClass = false;
          else if (ch === '/' && !inClass) break;
          body += ch; i++;
        }
        const closed = src[i] === '/';
        if (closed) i++;
        const fs = i;
        while (i < n && /[gimsuy]/.test(src[i])) i++;
        push('regex', s, body, { flags: src.slice(fs, i), closed });
        continue;
      }
      if (PUNCT.includes(c) || c === '-' || c === '+') { i++; push('punct', s, c); continue; }
      i++;
      push('unknown', s);
    }
    return out;
  }

  return { ParseError, tokenize };
});
