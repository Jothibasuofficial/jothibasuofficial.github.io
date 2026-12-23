/** Shared by the parts of lexer.js. */
JB.module('pg.jsVisualize.parts.LexerKit', () => {
  const KEYWORDS = new Set([
    'var', 'let', 'const', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'break', 'continue',
    'new', 'typeof', 'instanceof', 'in', 'of', 'delete', 'void', 'true', 'false', 'null', 'this', 'throw',
    'try', 'catch', 'finally', 'async', 'await', 'switch', 'case', 'default', 'class', 'extends', 'super',
    'import', 'export', 'yield', 'with', 'debugger',
  ]);

  /** A JavaScript-level error (SyntaxError while parsing) carrying its source position. */
  class JSError extends Error {
    constructor(name, message, line, col) { super(message); this.name = name; this.line = line || 0; this.col = col || 0; }
  }

  return { KEYWORDS, JSError };
});
