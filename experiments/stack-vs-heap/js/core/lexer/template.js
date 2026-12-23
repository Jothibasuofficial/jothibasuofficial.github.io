/** Template literals. */
JB.module('pg.stackVsHeap.parts.LexerTemplate', () => {
  const KEYWORDS = new Set(('break case catch class const continue debugger default delete do else export extends finally for function if import in ' +
    'instanceof let new of return super switch this throw try typeof var void while with yield async await static get set').split(' '));
  const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);
  // Longest first so ">>>=" wins over ">".
  const PUNCT = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--',
    '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>', '{', '}', '(', ')', '[', ']', ';', ',', '<', '>', '+', '-', '*', '/', '%', '&', '|', '^', '!', '~', '?', ':', '=', '.', '@', '#'];
  // After these tokens a "/" starts a regex literal rather than a division.
  const REGEX_AFTER_KW = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'yield', 'await', 'instanceof']);

  const isIdStart = (c) => /[A-Za-z_$À-￿]/.test(c);
  const isId = (c) => /[\w$À-￿]/.test(c);

  /** Scan a template literal body starting after the opening backtick; returns the index after the closing one. */
  function scanTemplate(s, i) {
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') return i + 1;
      if (c === '$' && s[i + 1] === '{') {
        let depth = 1; i += 2;
        while (i < s.length && depth > 0) {
          const d = s[i];
          if (d === '\\') { i += 2; continue; }
          if (d === '`') { i = scanTemplate(s, i + 1); continue; }
          if (d === '"' || d === "'") { const q = d; i++; while (i < s.length && s[i] !== q && s[i] !== '\n') i += s[i] === '\\' ? 2 : 1; i++; continue; }
          if (d === '{') depth++; else if (d === '}') depth--;
          i++;
        }
        continue;
      }
      i++;
    }
    return s.length;
  }

  return { KEYWORDS, LITERALS, PUNCT, REGEX_AFTER_KW, isIdStart, isId, scanTemplate };
});
