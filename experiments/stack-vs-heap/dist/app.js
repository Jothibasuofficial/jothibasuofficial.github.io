/*! Built from the parts listed in bundle.json. Edit those, then run "npm run build". */
'use strict';

/* ---- js/data/config.js ---- */
/**
 * Stack vs Heap Arena: constants and copy. The single home for magic numbers
 * (memory model, limits, playback) and for the educational text the UI shows.
 */
JB.module('pg.stackVsHeap.config', () => {
  return {
    /** Simplified 64-bit memory model (illustrative, not a byte-exact engine layout). */
    memory: {
      word: 8,               // bytes per stack slot / object field (64-bit)
      frameHeader: 16,       // return address + saved frame pointer
      objectHeader: 16,      // hidden class / shape pointer + properties pointer
      functionSize: 48,      // closure object + pointer to shared code
      collectionEntry: 16,   // Map / Set entry (key + value)
      stackBase: 0x7fffe000, // stack grows down from here
      heapBase: 0x60000000,  // heap grows up from here
      align: 16,
    },
    limits: {
      maxSteps: 400,         // stops runaway loops (the trace ends with a warning)
      maxObjects: 80,        // heap blocks captured per step
      maxFields: 24,         // fields captured per heap block
      maxString: 24,         // characters shown for a string value
      cardFields: 6,         // fields rendered inside a heap card before "+N more"
    },
    playback: { minSpeed: 0.5, maxSpeed: 4, defaultSpeed: 1.5 },
    layout: { cardWidth: 172, cardWidthSm: 150, gapX: 56, gapY: 16, pad: 16 },
    copy: {
      welcome: 'Pick an example or write your own JavaScript, then press Visualize. Each step shows which values live in stack slots, which objects were allocated on the heap, and which references point where.',
      modelNote: 'Language-level model: primitives behave as values and objects as references. Engines such as V8 may also box strings or large numbers on the heap, but because primitives are immutable they behave exactly like copied values. Sizes are a rough 64-bit estimate.',
      customLesson: 'Your own program. Declare variables with let, const or var at the top level or inside functions; each executed statement becomes one step. Function calls push frames; loops and if-blocks are traced line by line.',
      limitsNote: 'Synchronous code only (timers and promises are not traced). Block-scoped loop variables are not shown. Very long loops stop after 400 steps.',
    },
    legend: [
      { cls: 'prim', label: 'Primitive slot', tip: 'Value stored directly in the stack slot' },
      { cls: 'ref', label: 'Reference slot', tip: 'Slot holds the heap address of an object' },
      { cls: 'live', label: 'Live object', tip: 'Reachable from a stack slot' },
      { cls: 'garbage', label: 'Unreachable', tip: 'No path from any root: eligible for GC' },
    ],
  };
});

/* ---- js/data/presets.js ---- */
/**
 * Stack vs Heap Arena: curated example programs.
 * Presets 1-9 are the original arena's examples (code kept, comments clarified);
 * 10-13 add call frames, pass-by-sharing, loops and recursion.
 * Each preset carries a short lesson shown in the inspector.
 */
JB.module('pg.stackVsHeap.presets', () => {
  const L = (...lines) => lines.join('\n');

  const PRESETS = [
    {
      id: 'primitives', title: 'Primitive copying', icon: 'fa-box',
      code: L('// 1. Primitive Copying', 'let a = 5;', 'let b = a;', 'a = 10;', '// a is 10, b is still 5 (copied by value)'),
      lesson: 'Primitives (numbers, strings, booleans, null, undefined, bigint, symbol) are stored directly in the variable\'s stack slot. Assigning one variable to another copies the value, so the two slots are independent afterwards.',
    },
    {
      id: 'references', title: 'Array references', icon: 'fa-link',
      code: L('// 2. Reference Copying (Arrays)', 'let x = [1, 2, 3];', 'let y = x;', 'x.push(4);', '// Both x and y see the change (copied by reference)'),
      lesson: 'Arrays and objects live on the heap. A variable only holds a reference (an address). `let y = x` copies that address, not the array, so a mutation through `x` is visible through `y`.',
    },
    {
      id: 'sharing', title: 'Object sharing', icon: 'fa-handshake',
      code: L('// 3. Object Sharing & Mutation', 'let person = { name: "Jothibasu", age: 30 };', 'let job = { person: person, title: "Dev" };', '', 'person.age = 31;', '// job.person.age also becomes 31'),
      lesson: 'A heap object can hold references to other heap objects. `job.person` and `person` point at the same block, so changing `age` once is seen through both paths.',
    },
    {
      id: 'equality', title: 'Pointer equality', icon: 'fa-scale-balanced',
      code: L('// 4. Pointer Equality vs Value', 'let obj1 = { val: 100 };', 'let obj2 = { val: 100 };', 'let obj3 = obj1;', '', 'let sameContent = obj1 === obj2; // false: different addresses', 'let sameObject = obj1 === obj3;  // true: same address'),
      lesson: 'For objects, `===` compares references, not contents. Two objects with identical fields are still two separate heap blocks, so they are not equal; two references to the same block are.',
    },
    {
      id: 'arrays', title: 'Array-object trees', icon: 'fa-sitemap',
      code: L('// 5. Array-Object Tree Mapping', 'let users = [', '  { id: 1 },', '  { id: 2 }', '];', '', 'let first = users[0];', "// 'users' references an array, which references two objects."),
      lesson: 'An array of objects is really an array of references. `users[0]` reads a reference out of the array, so `first` points at the very same object the array holds.',
    },
    {
      id: 'gc', title: 'Garbage collection', icon: 'fa-recycle',
      code: L('// 6. Garbage Collection Lifecycle', 'let buffer = { data: "temp" };', 'let ptr = buffer;', '', 'buffer = null;', "// The object survives via 'ptr'.", 'ptr = null;', '// Zero references remain. GC will reclaim memory.'),
      lesson: 'Setting a variable to `null` drops a reference; it does not delete the object. The garbage collector reclaims a block only once nothing reachable from the stack (the roots) points to it.',
    },
    {
      id: 'circular', title: 'Circular references', icon: 'fa-infinity',
      code: L('// 7. Circular References', 'let nodeA = { name: "A" };', 'let nodeB = { name: "B" };', '', 'nodeA.friend = nodeB;', 'nodeB.friend = nodeA;', '// Complex memory graph with interconnecting pointers.', '', 'nodeA = null;', 'nodeB = null;', '// The cycle is unreachable: mark-and-sweep GC still collects it.'),
      lesson: 'Objects may reference each other in a cycle. Modern JavaScript engines use tracing (mark-and-sweep) collection, so a cycle that is no longer reachable from any root is collected, even though each object is still referenced by the other.',
    },
    {
      id: 'deepNested', title: 'Deep nesting', icon: 'fa-diagram-project',
      code: L('// 8. Deep Nested Objects', 'let config = { ', '  meta: { ', '    version: 1.0, ', '    tags: ["prod"] ', '  } ', '};', '', 'let tags = config.meta.tags;', '// Visualization of deep heap nesting and leaf pointers.'),
      lesson: 'Nested literals allocate one heap block per object or array. Reading `config.meta.tags` follows two pointers and copies the final reference into `tags`, giving a direct shortcut to a leaf block.',
    },
    {
      id: 'memoryLeak', title: 'Accidental retention', icon: 'fa-droplet',
      code: L("// 9. Accidental retention (how 'leaks' happen)", 'let root = { data: { secret: "123" } };', 'let dataPtr = root.data;', '', 'root = null;', "// 'root' is gone, but the inner 'data' object is kept alive by dataPtr."),
      lesson: 'Dropping the parent makes only the parent unreachable. Any surviving reference to an inner object keeps that object alive. Forgotten references in caches, listeners and closures are how most real memory leaks happen.',
    },
    {
      id: 'frames', title: 'Call frames', icon: 'fa-layer-group',
      code: L('// 10. Call frames: pushed on call, popped on return', 'function makePoint(x, y) {', '  let label = "P";', '  let point = { x: x, y: y, label: label };', '  return point;', '}', '', 'let p = makePoint(3, 4);', "// makePoint's frame (x, y, label) is gone,", '// but the object it built survives because p references it.'),
      lesson: 'Each call pushes a stack frame holding its parameters and locals. Returning pops the frame and its primitives vanish instantly, with no GC involved. Heap objects created inside the call survive if a reference escapes.',
    },
    {
      id: 'sharingArgs', title: 'Passing objects', icon: 'fa-right-left',
      code: L('// 11. Passing objects to functions (pass by sharing)', 'function rename(user, newName) {', '  user.name = newName;       // mutates the shared object', '  user = { name: "Ghost" };  // rebinds only the local copy', '  return user;', '}', '', 'let me = { name: "Jothibasu" };', 'let result = rename(me, "Grace");', '// me.name is now "Grace", but me still points at the original object.'),
      lesson: 'JavaScript passes a copy of the reference ("pass by sharing"). Mutating through the parameter changes the caller\'s object; reassigning the parameter only changes the local copy inside the frame.',
    },
    {
      id: 'loop', title: 'Growing an array', icon: 'fa-arrows-rotate',
      code: L('// 12. Building an array in a loop', 'let squares = [];', 'for (let i = 1; i <= 4; i++) {', '  squares.push(i * i);', '}', 'let count = squares.length;'),
      lesson: 'The array stays at one heap address while it grows; only its contents change. `count` copies a number out of the array into its own stack slot. (The block-scoped loop counter `i` is not shown.)',
    },
    {
      id: 'recursion', title: 'Recursion', icon: 'fa-stairs',
      code: L('// 13. Recursion: one frame per call', 'function factorial(n) {', '  if (n <= 1) {', '    return 1;', '  }', '  let rest = factorial(n - 1);', '  return n * rest;', '}', '', 'let result = factorial(4);'),
      lesson: 'Every recursive call pushes its own frame with its own `n`, so the stack grows four frames deep and then unwinds as each call returns. Too deep a recursion exhausts the stack ("Maximum call stack size exceeded").',
    },
  ];

  const byId = (id) => PRESETS.find((p) => p.id === id) || null;
  return { list: PRESETS, byId, defaultId: 'primitives' };
});

/* ---- js/core/lexer/template.js ---- */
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

/* ---- js/core/lexer.js ---- */
/**
 * Lexer: a small, forgiving JavaScript tokenizer. Pure and DOM-free.
 * Used twice: by the instrumenter (so brackets inside strings, templates and
 * comments never confuse statement splitting) and by the code editor (syntax
 * highlighting). It never throws: unterminated input becomes a final token.
 *
 *   tokenize('let a = "x"; // hi') -> [{ type: 'keyword', value: 'let', start, end, line }, ...]
 *   types: space | newline | comment | string | template | regex | number | keyword | literal | ident | punct
 */
JB.module('pg.stackVsHeap.lexer', (JB) => {
  const { KEYWORDS, LITERALS, PUNCT, REGEX_AFTER_KW, isIdStart, isId, scanTemplate } = JB.require('pg.stackVsHeap.parts.LexerTemplate');

  function tokenize(src) {
    const s = String(src == null ? '' : src);
    const out = [];
    let i = 0, line = 1, prevSig = null;
    const push = (type, start, end) => {
      const tok = { type, value: s.slice(start, end), start, end, line };
      out.push(tok);
      if (type !== 'space' && type !== 'newline' && type !== 'comment') prevSig = tok;
      for (let k = start; k < end; k++) if (s.charCodeAt(k) === 10) line++;
      return tok;
    };
    const regexAllowed = () => !prevSig ||
      (prevSig.type === 'punct' && !/^[)\]}]$/.test(prevSig.value) && prevSig.value !== '++' && prevSig.value !== '--') ||
      (prevSig.type === 'keyword' && REGEX_AFTER_KW.has(prevSig.value));

    while (i < s.length) {
      const c = s[i], start = i;
      if (c === '\n') { push('newline', i, ++i); continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === ' ') {
        while (i < s.length && /[ \t\r\f\v ]/.test(s[i])) i++;
        push('space', start, i); continue;
      }
      if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; push('comment', start, i); continue; }
      if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; push('comment', start, i); continue; }
      if (c === '"' || c === "'") {
        i++;
        while (i < s.length && s[i] !== c && s[i] !== '\n') i += s[i] === '\\' ? 2 : 1;
        if (s[i] === c) i++;
        push('string', start, Math.min(i, s.length)); continue;
      }
      if (c === '`') { i = scanTemplate(s, i + 1); push('template', start, i); continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
        if (c === '0' && /[xXbBoO]/.test(s[i + 1] || '')) { i += 2; while (i < s.length && /[0-9a-fA-F_]/.test(s[i])) i++; }
        else {
          while (i < s.length && /[0-9_]/.test(s[i])) i++;
          if (s[i] === '.') { i++; while (i < s.length && /[0-9_]/.test(s[i])) i++; }
          if (/[eE]/.test(s[i] || '') && /[-+0-9]/.test(s[i + 1] || '')) { i += 2; while (i < s.length && /[0-9]/.test(s[i])) i++; }
        }
        if (s[i] === 'n') i++;
        push('number', start, i); continue;
      }
      if (isIdStart(c)) {
        while (i < s.length && isId(s[i])) i++;
        const word = s.slice(start, i);
        const afterDot = prevSig && prevSig.type === 'punct' && (prevSig.value === '.' || prevSig.value === '?.');
        push(afterDot ? 'ident' : LITERALS.has(word) ? 'literal' : KEYWORDS.has(word) ? 'keyword' : 'ident', start, i); continue;
      }
      if (c === '/' && regexAllowed()) {
        let j = i + 1, inClass = false, ok = false;
        while (j < s.length && s[j] !== '\n') {
          if (s[j] === '\\') { j += 2; continue; }
          if (s[j] === '[') inClass = true; else if (s[j] === ']') inClass = false;
          else if (s[j] === '/' && !inClass) { ok = true; j++; break; }
          j++;
        }
        if (ok) { while (j < s.length && /[a-z]/i.test(s[j])) j++; i = j; push('regex', start, i); continue; }
      }
      const p = PUNCT.find((op) => s.startsWith(op, i));
      i += p ? p.length : 1;
      push('punct', start, i);
    }
    return out;
  }

  const isSignificant = (t) => t.type !== 'space' && t.type !== 'newline' && t.type !== 'comment';

  return { tokenize, isSignificant, KEYWORDS, LITERALS };
});

/* ---- js/core/instrumenter/kit.js ---- */
/** Shared by the parts of instrumenter.js. */
JB.module('pg.stackVsHeap.parts.InstrumenterKit', () => {
  const IDENT_RE = /^[A-Za-z_$À-￿][\w$À-￿]*$/;

  /** A closure that reads every name in its own scope, skipping TDZ / missing bindings. */
  function snapshotFn(names) {
    const reads = [...names].filter((n) => IDENT_RE.test(n) && n !== '__rt' && n !== 'console').map((n) => 'try{__s[' + JSON.stringify(n) + ']=' + n + '}catch(__e){}').join('');
    return 'function(){var __s={};' + reads + 'return __s}';
  }

  return { IDENT_RE, snapshotFn };
});

/* ---- js/core/instrumenter/names.js ---- */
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

/* ---- js/core/instrumenter/split.js ---- */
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

/* ---- js/core/instrumenter/classify.js ---- */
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

/* ---- js/core/instrumenter/emit.js ---- */
/** Writing the statement back with its reports. */
JB.module('pg.stackVsHeap.parts.InstrumenterEmit', (JB) => {
  const { snapshotFn } = JB.require('pg.stackVsHeap.parts.InstrumenterKit');
  const InstrumenterClassify = JB.require('pg.stackVsHeap.parts.InstrumenterClassify');

  const snippetOf = (text) => text.replace(/\/\/[^\n]*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, 140);

  class InstrumenterEmit extends InstrumenterClassify {
    /** Emit instrumented code for lines [from, to] inside scope `ctx`. */
    emit(from, to, ctx) {
      let out = '';
      this.split(from, to).forEach((it) => {
        if (it.type !== 'chunk') { out += this.textOf(it.from, it.to) + '\n'; return; }
        const c = this.classify(it);
        const text = this.textOf(it.from, it.to);
        if (c.kind === 'fnOpaque') {
          if (c.name && !ctx.inBlock) ctx.hoisted.add(c.name);   // declarations are hoisted to the top of their scope
          out += text + '\n';
          return;
        }
        if (c.kind === 'fnDecl' || c.kind === 'fnVar') {
          const fctx = { inBlock: false, fn: true, names: new Set(c.params), hoisted: new Set() };
          const body = this.emit(it.from + 1, it.to - 1, fctx);
          const id = this.addChunk({ kind: 'call', line: c.line, endLine: c.line, snippet: snippetOf(this.info[c.line - 1].text), name: c.name, label: c.name + '(' + c.params.join(', ') + ')', params: c.params, hoisted: [...fctx.hoisted], declares: [] });
          fctx.hoisted.forEach((n) => fctx.names.add(n));
          // enter() lives inside the try block so its snapshot closure can see the body's let/const bindings.
          const enter = 'try{__rt.enter(' + id + ', ' + snapshotFn(fctx.names) + ');\n';
          if (c.kind === 'fnDecl') {
            if (!ctx.inBlock) ctx.hoisted.add(c.name);
            out += this.textOf(it.from, it.from) + '\n' + enter + body + '}finally{__rt.leave()}\n' + this.textOf(it.to, it.to) + '\n';
          } else {
            const did = this.addChunk({ kind: 'stmt', line: c.line, endLine: c.endLine, snippet: snippetOf(this.info[c.line - 1].text) + ' … }', declares: c.declares });
            this.declare(ctx, c.declares, c.declKind);
            out += '__rt.at(' + did + ');' + this.textOf(it.from, it.from) + '\n' + enter + body + '}finally{__rt.leave()}\n' + this.textOf(it.to, it.to) + '\n;__rt.t(' + did + ');\n';
          }
          return;
        }
        if (c.kind === 'control') {
          const id = this.addChunk({ kind: 'control', line: c.line, endLine: c.line, snippet: snippetOf(this.info[c.line - 1].text), declares: [] });
          const inner = this.emit(it.from + 1, it.to - 1, Object.assign({}, ctx, { inBlock: true, parent: ctx }));
          out += '__rt.at(' + id + ');' + this.textOf(it.from, it.from) + '\n' + inner + this.textOf(it.to, it.to) + '\n';
          return;
        }
        if (c.kind === 'return' && ctx.fn) {
          const id = this.addChunk({ kind: 'return', line: c.line, endLine: c.endLine, snippet: snippetOf(text), declares: [] });
          const sig = c.sig;
          const lastSig = sig[sig.length - 1].value === ';' ? sig.length - 2 : sig.length - 1;
          let expr = 'undefined';
          if (lastSig >= 1) {
            const a = sig[1].start, b = sig[lastSig].end;
            expr = this.src.slice(a, b);
          }
          // Keep any leading text on the first line (indentation) and trailing comments intact.
          const lineStart = this.lineOffset(c.line), lineEnd = this.lineOffset(c.endLine) + this.lines[c.endLine - 1].length;
          const before = this.src.slice(lineStart, sig[0].start), after = this.src.slice(sig[sig.length - 1].end, lineEnd);
          out += before + '__rt.at(' + id + ');return __rt.ret(' + id + ', (' + expr + '\n));' + after + '\n';
          return;
        }
        const declares = c.declares || [];
        const id = this.addChunk({ kind: 'stmt', line: c.line, endLine: c.endLine, snippet: snippetOf(text), declares: [] });
        this.chunks[id].declares = this.declare(ctx, declares, c.declKind);
        out += '__rt.at(' + id + ');' + text + '\n;__rt.t(' + id + ');\n';
      });
      return out;
    }

    /** Record declarations on the right scope; returns names visible to the frame snapshot. */
    declare(ctx, names, kind) {
      if (!names || !names.length) return [];
      if (ctx.inBlock && kind !== 'var') return [];         // block-scoped: not visible from the frame snapshot
      let scope = ctx;
      while (scope.inBlock && scope.parent) scope = scope.parent; // `var` hoists to the function scope
      names.forEach((n) => scope.names.add(n));
      return names;
    }
  }

  return InstrumenterEmit;
});

/* ---- js/core/instrumenter.js ---- */
/**
 * Instrumenter: rewrites a JavaScript program so that running it reports its
 * memory after every statement. Pure (string in, string + metadata out).
 *
 * Strategy (token-aware, line-based, deliberately small):
 *   1. split lines into statements ("chunks") using bracket depth from the lexer,
 *      so brackets inside strings, templates and comments are ignored;
 *   2. in "deep" mode, recurse into multi-line function bodies (each call pushes a
 *      frame) and control blocks (if / for / while / do / try), so loops and calls
 *      are traced line by line; "shallow" mode traces only top-level statements;
 *   3. after each statement emit `;__rt.t(id);`, wrap function bodies with
 *      `__rt.enter(id, snapshot)` ... `finally { __rt.leave() }`, and turn
 *      `return expr` into `return __rt.ret(id, (expr))`.
 * Snapshots are closures created inside each scope, so they read the real
 * bindings (shadowing, closures, TDZ all behave exactly like the engine).
 */
JB.module('pg.stackVsHeap.instrumenter', (JB) => {
  const { patternNames, declaredNames, analyse } = JB.require('pg.stackVsHeap.parts.InstrumenterNames');
  const { snapshotFn } = JB.require('pg.stackVsHeap.parts.InstrumenterKit');
  const InstrumenterEmit = JB.require('pg.stackVsHeap.parts.InstrumenterEmit');

  function instrument(source, opts) { return new Instrumenter(source, opts).run(); }

  /** Rewrites one program so that every statement reports to the tracer. */
  class Instrumenter extends InstrumenterEmit {
    run() {
      const mode = (this.opts && this.opts.mode) || 'deep';
      this.deep = mode === 'deep';
      this.src = String(this.source == null ? '' : this.source).replace(/\r\n?/g, '\n');
      const { lines, info } = analyse(this.src);
      Object.assign(this, { lines, info });
      this.chunks = [{ id: 0, kind: 'program', line: 0, endLine: 0, snippet: '(program start)', name: 'global', label: 'global', params: [], hoisted: [], declares: [] }];

      this.offsets = [0];
      for (let i = 0; i < this.lines.length; i++) this.offsets.push(this.offsets[i] + this.lines[i].length + 1);

      const root = { inBlock: false, fn: false, names: new Set(), hoisted: new Set() };
      const body = this.emit(1, this.lines.length, root);
      root.hoisted.forEach((n) => root.names.add(n));
      this.chunks[0].hoisted = [...root.hoisted];
      const code = "'use strict';\n__rt.enter(0, " + snapshotFn(root.names) + ');\n' + body;
      return { code, chunks: this.chunks, mode, globals: [...root.names] };
    }
  }

  return { instrument, analyse, patternNames, declaredNames, snapshotFn };
});

/* ---- js/core/tracer/format.js ---- */
/** Values as they appear in memory. */
JB.module('pg.stackVsHeap.parts.TracerFormat', () => {
  const hex = (n) => '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const align = (n, a) => Math.ceil(n / a) * a;

  /** Display a primitive the way a developer would read it. */
  function primDisplay(v, maxString) {
    const t = v === null ? 'null' : typeof v;
    let d;
    if (t === 'string') { const s = v.length > maxString ? v.slice(0, maxString - 1) + '…' : v; d = JSON.stringify(s); }
    else if (t === 'number') d = Object.is(v, -0) ? '-0' : String(v);
    else if (t === 'bigint') d = String(v) + 'n';
    else if (t === 'symbol') d = v.toString();
    else d = String(v);
    return { kind: 'prim', type: t, display: d };
  }

  /** Circular-safe, length-capped text for console output. */
  function formatValue(v, depth) {
    if (typeof v === 'string') return v;
    if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return primDisplay(v, 80).display;
    if (typeof v === 'function') return 'ƒ ' + (v.name || 'anonymous');
    const seen = new WeakSet();
    try {
      const s = JSON.stringify(v, (k, x) => {
        if (typeof x === 'bigint') return String(x) + 'n';
        if (typeof x === 'function') return 'ƒ ' + (x.name || 'anonymous');
        if (x && typeof x === 'object') { if (seen.has(x)) return '[Circular]'; seen.add(x); }
        return x;
      });
      return (s === undefined ? String(v) : s).slice(0, depth || 200);
    } catch (e) { return Object.prototype.toString.call(v); }
  }

  function kindOf(v) {
    if (typeof v === 'function') { try { return /^class[\s{]/.test(Function.prototype.toString.call(v)) ? 'class' : 'function'; } catch (e) { return 'function'; } }
    if (Array.isArray(v)) return 'array';
    if (typeof Map !== 'undefined' && v instanceof Map) return 'map';
    if (typeof Set !== 'undefined' && v instanceof Set) return 'set';
    if (v instanceof Date) return 'date';
    return 'object';
  }

  return { hex, align, primDisplay, formatValue, kindOf };
});

/* ---- js/core/tracer/recording/snapshot.js ---- */
/** Stack and heap at one moment. */
JB.module('pg.stackVsHeap.parts.RecordingSnapshot', (JB) => {
  const { hex, align, primDisplay, kindOf } = JB.require('pg.stackVsHeap.parts.TracerFormat');

  class RecordingSnapshot {
    constructor(tracer, prog) { this.tracer = tracer; this.prog = prog; }

    idOf(v) {
      let id = this.ids.get(v);
      if (!id) {
        id = ++this.nextId;
        this.ids.set(v, id);
        this.alloc.set(id, { address: this.heapCursor });
        this.heapCursor += align(Math.max(this.tracer.sizeOf(kindOf(v), v), this.o.align), this.o.align);
      }
      return id;
    }

    snapshot(kind, chunk, extra) {
      const heap = {}, order = [], depth = {}, queue = [];
      let heapTruncated = false;
      const encode = (v, d) => {
        if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return primDisplay(v, this.o.maxString);
        const id = this.idOf(v);
        if (!(id in depth)) {
          if (order.length >= this.o.maxObjects) { heapTruncated = true; return { kind: 'ref', ref: id }; }
          depth[id] = d; order.push(id); queue.push([v, id, d]);
        }
        return { kind: 'ref', ref: id };
      };
      let addr = this.o.stackBase;
      const outFrames = this.frames.map((f) => {
        let vals = {};
        try { vals = f.snap() || {}; } catch (e) { vals = {}; }
        const names = [...f.declared].filter((n) => Object.prototype.hasOwnProperty.call(vals, n));
        const base = addr;
        const slots = names.map((name, k) => ({ name, address: hex(base - this.o.frameHeader - (k + 1) * this.o.word), value: encode(vals[name], 1) }));
        const size = this.o.frameHeader + this.o.word * slots.length;
        addr -= size;
        return { fid: f.fid, name: f.name, label: f.label, line: f.line, base: hex(base), size, slots };
      });
      const shot = { index: this.steps.length, kind, line: chunk ? chunk.line : 0, endLine: chunk ? chunk.endLine : 0, snippet: chunk ? chunk.snippet : '', chunkId: chunk ? chunk.id : 0, frames: outFrames, heap, order, depth, consoleCount: this.logs.length };
      if (extra && 'returnValue' in extra) shot.returnValue = encode(extra.returnValue, 1);
      if (extra && extra.error) shot.error = extra.error;
      while (queue.length) {
        const [v, id, d] = queue.shift();
        heap[id] = this.tracer.describe(v, id, this.alloc.get(id).address, (x) => encode(x, d + 1));
      }
      if (heapTruncated) shot.heapTruncated = true;
      return shot;
    }
  }

  return RecordingSnapshot;
});

/* ---- js/core/tracer/recording.js ---- */
/** One run, recorded. */
JB.module('pg.stackVsHeap.parts.TracerRecording', (JB) => {
  const { formatValue } = JB.require('pg.stackVsHeap.parts.TracerFormat');
  const RecordingSnapshot = JB.require('pg.stackVsHeap.parts.RecordingSnapshot');

  const HALT = { svhHalt: true, toString: () => 'Step limit reached' };

  function record(tracer, prog) { return new Recording(tracer, prog).run(); }

  /** One run of an instrumented program: a snapshot of stack and heap after every statement. */
  class Recording extends RecordingSnapshot {
    run() {
      this.o = this.tracer.opts;
      const chunks = this.prog.chunks;
      this.steps = [];
      this.frames = [];
      this.logs = [];
      this.ids = new Map();
      this.alloc = new Map();
      this.nextId = 0;
      this.heapCursor = this.o.heapBase;
      let fid = 0, cur = 0;
      this.halted = false;
      this.truncated = false;

      const rt = {
        enter: (id, snap) => {
          const c = chunks[id];
          this.frames.push({ fid: ++fid, name: c.name, label: c.label, line: c.line, snap, declared: new Set([].concat(c.params || [], c.hoisted || [])) });
          this.step(id === 0 ? 'start' : 'call', c);
        },
        leave: () => { this.frames.pop(); },
        at: (id) => { cur = id; },
        t: (id) => {
          const c = chunks[id];
          const f = this.frames[this.frames.length - 1];
          if (f) (c.declares || []).forEach((n) => f.declared.add(n));
          this.step('stmt', c);
        },
        ret: (id, value) => { this.step('return', chunks[id], { returnValue: value }); return value; },
      };
      const fakeConsole = { log: this.log('log'), info: this.log('info'), warn: this.log('warn'), error: this.log('error'), debug: this.log('log'), table: this.log('log'), dir: this.log('log') };

      let error = null;
      try { this.prog.fn(rt, fakeConsole); } catch (e) {
        if (e !== HALT) {
          const c = chunks[cur] || null;
          error = { phase: 'runtime', name: (e && e.name) || 'Error', message: (e && e.message) || String(e), line: c && c.line ? c.line : null };
          this.halted = false;
          if (this.steps.length < this.o.maxSteps + 1) this.steps.push(this.snapshot('error', c && c.line ? c : null, { error }));
        }
      }
      this.frames.length = 0;
      return { ok: !error, steps: this.steps, error, truncated: this.truncated, console: this.logs, mode: this.prog.mode, chunks, objectCount: this.nextId };
    }

    step(kind, chunk, extra) {
      if (this.halted) throw HALT;
      if (this.steps.length >= this.o.maxSteps) { this.halted = this.truncated = true; throw HALT; }
      this.steps.push(this.snapshot(kind, chunk, extra));
    }

    log(level) { return (...args) => { this.logs.push({ level, text: args.map((a) => formatValue(a)).join(' '), step: this.steps.length }); }; }
  }

  return { record };
});

/* ---- js/core/tracer/describe.js ---- */
/** One heap block as plain data. */
JB.module('pg.stackVsHeap.parts.TracerDescribe', (JB) => {
  const Emitter = JB.require('core.Emitter');
  const { hex, primDisplay, kindOf } = JB.require('pg.stackVsHeap.parts.TracerFormat');

  class MemoryTracerDescribe extends Emitter {
    /** Shallow, immutable description of one heap block; child values are encoded by `enc`. */
    describe(v, id, address, enc) {
      const o = this.opts;
      const kind = kindOf(v);
      const fields = [];
      let more = 0, label;
      const add = (key, get) => {
        if (fields.length >= o.maxFields) { more++; return; }
        let value;
        try { value = enc(get()); } catch (e) { value = { kind: 'prim', type: 'error', display: '⚠ getter threw' }; }
        fields.push({ key: String(key), value });
      };
      try {
        if (kind === 'array') {
          label = 'Array(' + v.length + ')';
          for (let i = 0; i < v.length; i++) { if (fields.length >= o.maxFields) { more = v.length - i; break; } if (i in v) add(i, () => v[i]); else fields.push({ key: String(i), value: { kind: 'prim', type: 'empty', display: 'empty' } }); }
        } else if (kind === 'map') {
          label = 'Map(' + v.size + ')';
          v.forEach((val, key) => add(typeof key === 'object' && key ? '{…}' : primDisplay(key, 12).display, () => val));
        } else if (kind === 'set') {
          label = 'Set(' + v.size + ')';
          let i = 0; v.forEach((val) => add(i++, () => val));
        } else if (kind === 'date') {
          label = 'Date';
          fields.push({ key: 'time', value: primDisplay(isNaN(v) ? 'Invalid Date' : v.toISOString(), 30) });
        } else {
          if (kind === 'function') label = 'ƒ ' + (v.name || 'anonymous');
          else if (kind === 'class') label = 'class ' + (v.name || 'anonymous');
          else { const proto = Object.getPrototypeOf(v); const ctor = proto && proto.constructor && proto.constructor.name; label = proto === null ? 'Object (null proto)' : ctor && ctor !== 'Object' ? ctor : 'Object'; }
          Object.keys(v).forEach((k) => add(k, () => v[k]));
        }
      } catch (e) { label = label || 'Object'; }
      return { id, kind, label, address: hex(address), size: this.sizeOf(kind, v), fields, more };
    }

    /** Rough 64-bit size model (see data/config.js). */
    sizeOf(kind, v) {
      const o = this.opts;
      try {
        if (kind === 'function' || kind === 'class') return o.functionSize;
        if (kind === 'array') return o.objectHeader + o.word * v.length;
        if (kind === 'map' || kind === 'set') return o.objectHeader * 2 + o.collectionEntry * v.size;
        if (kind === 'date') return o.objectHeader + o.word;
        return o.objectHeader + o.word * Object.keys(v).length;
      } catch (e) { return o.objectHeader; }
    }
  }

  return MemoryTracerDescribe;
});

/* ---- js/core/tracer.js ---- */
/**
 * MemoryTracer: compiles a program with the Instrumenter, runs it, and records
 * one immutable memory snapshot per executed statement.
 * DOM-free and deterministic for deterministic programs: object ids and heap
 * addresses come from allocation order, never from timers or randomness.
 *
 *   const tracer = new MemoryTracer();
 *   tracer.on('trace', (t) => ...);
 *   const trace = tracer.run('let a = [1]; let b = a;');
 *   trace.steps[2].frames[0].slots   // [{ name: 'a', value: { kind: 'ref', ref: 1 } }, { name: 'b', ... }]
 *
 * A step:  { index, kind: start|call|stmt|return|error, line, endLine, snippet,
 *            frames: [{ fid, name, label, base, size, slots: [{ name, address, value }] }],
 *            heap: { id: { id, kind, label, address, size, fields: [{ key, value }], more } },
 *            order: [ids in BFS order], depth: { id: hops from the stack }, returnValue?, error? }
 * A value: { kind: 'prim', type, display }  |  { kind: 'ref', ref: id }
 */
JB.module('pg.stackVsHeap.MemoryTracer', (JB) => {
  const config = JB.require('pg.stackVsHeap.config');
  const { instrument } = JB.require('pg.stackVsHeap.instrumenter');
  const { record } = JB.require('pg.stackVsHeap.parts.TracerRecording');
  const { hex, primDisplay, formatValue } = JB.require('pg.stackVsHeap.parts.TracerFormat');
  const MemoryTracerDescribe = JB.require('pg.stackVsHeap.parts.TracerDescribe');

  class MemoryTracer extends MemoryTracerDescribe {
    constructor(opts) {
      super();
      this.opts = Object.assign({}, config.limits, config.memory, opts);
    }

    /** Compile with deep instrumentation, falling back to shallow, then to the real syntax error. */
    compile(source) {
      for (const mode of ['deep', 'shallow']) {
        const inst = instrument(source, { mode });
        try { return Object.assign(inst, { fn: new Function('__rt', 'console', inst.code) }); } catch (e) { /* try the next mode */ }
      }
      try { new Function("'use strict';\n" + source); } catch (e) { return { error: { name: e.name, message: e.message, line: this.locateSyntaxError(source) } }; }
      return { error: { name: 'Error', message: 'This program could not be instrumented. Try splitting long statements onto separate lines.', line: null } };
    }

    /** Best-effort line of a syntax error: the first top-level statement that does not compile alone. */
    locateSyntaxError(source) {
      const inst = instrument(source, { mode: 'shallow' });
      const lines = String(source).split('\n');
      for (const c of inst.chunks.slice(1)) {
        const text = lines.slice(c.line - 1, c.endLine).join('\n');
        try { new Function("'use strict';\n" + text); } catch (e) { if (!/return/.test(e.message)) return c.line; }
      }
      return null;
    }

    run(source) {
      const prog = this.compile(source);
      if (prog.error) {
        const trace = { ok: false, steps: [], error: Object.assign({ phase: 'compile' }, prog.error), truncated: false, console: [], mode: null, chunks: [] };
        this.last = trace;
        this.emit('trace', trace);
        return trace;
      }
      const trace = record(this, prog);
      this.last = trace;
      this.emit('trace', trace);
      return trace;
    }
  }

  MemoryTracer.formatValue = formatValue;
  MemoryTracer.primDisplay = primDisplay;
  MemoryTracer.hex = hex;
  return MemoryTracer;
});

/* ---- js/core/timeline/collector.js ---- */
/** Which objects are reachable. */
JB.module('pg.stackVsHeap.parts.TimelineCollector', (JB) => {
  const Emitter = JB.require('core.Emitter');

  class TimelineCollector extends Emitter {
    setAutoGC(on) {
      if (this.autoGC === !!on) return false;
      this.autoGC = !!on;
      this._cache.clear();
      this.emit('change', { index: this.index, prev: this.index, reason: 'policy' });
      return true;
    }

    /** Reclaim every unreachable object visible at the current step. Returns the reclaimed objects. */
    sweep() {
      const v = this.view(this.index);
      if (!v.garbage.length) return [];
      this.sweeps.push(this.index);
      this._cache.clear();
      this.emit('sweep', { index: this.index, objects: v.garbage });
      this.emit('change', { index: this.index, prev: this.index, reason: 'sweep' });
      return v.garbage;
    }

    /** Last step before `i` where object `id` was reachable (or -1). */
    lastReach(id, i) {
      const r = this._reach.get(id) || [];
      let best = -1;
      for (let k = 0; k < r.length && r[k] < i; k++) best = r[k];
      return best;
    }

    isSwept(since, i) {
      if (this.autoGC && i > since) return true;
      return this.sweeps.some((p) => p >= since && p <= i);
    }

    /** Largest live heap over the whole trace (used to scale meters). */
    peakHeap() {
      let peak = 0;
      for (let i = 0; i < this.size; i++) { const v = this.view(i); peak = Math.max(peak, v.stats.heapBytes + v.stats.garbageBytes); }
      return peak;
    }
  }

  return TimelineCollector;
});

/* ---- js/core/timeline/view.js ---- */
/** Everything to draw at one step. */
JB.module('pg.stackVsHeap.parts.TimelineView', (JB) => {
  const TimelineCollector = JB.require('pg.stackVsHeap.parts.TimelineCollector');

  class TimelineView extends TimelineCollector {
    /** Everything a renderer needs for step `i`: frames, live + garbage nodes, links, stats. */
    view(i) {
      if (i == null) i = this.index;
      if (!this.size) return null;
      if (this._cache.has(i)) return this._cache.get(i);
      const step = this.steps[i];
      const live = step.order.map((id) => Object.assign({}, step.heap[id], { state: 'live', depth: step.depth[id] }));
      const garbage = [];
      this._reach.forEach((reach, id) => {
        if (reach[0] >= i || step.heap[id]) return;
        const j = this.lastReach(id, i);
        if (j < 0) return;
        const since = j + 1;
        if (this.isSwept(since, i)) return;
        garbage.push(Object.assign({}, this.steps[j].heap[id], { state: 'garbage', depth: this.steps[j].depth[id] || 1, since }));
      });
      garbage.sort((a, b) => a.id - b.id);
      const nodes = live.concat(garbage);
      const visible = new Set(nodes.map((n) => n.id));
      const links = [];
      step.frames.forEach((f) => f.slots.forEach((s) => {
        if (s.value.kind === 'ref' && visible.has(s.value.ref)) links.push({ key: 's:' + f.fid + ':' + s.name, from: { type: 'slot', fid: f.fid, name: s.name }, to: s.value.ref, kind: 'stack' });
      }));
      if (step.returnValue && step.returnValue.kind === 'ref' && visible.has(step.returnValue.ref)) {
        const top = step.frames[step.frames.length - 1];
        links.push({ key: 'r:' + (top ? top.fid : 0), from: { type: 'return', fid: top ? top.fid : 0 }, to: step.returnValue.ref, kind: 'stack' });
      }
      nodes.forEach((n) => n.fields.forEach((fl) => {
        if (fl.value.kind === 'ref' && visible.has(fl.value.ref)) links.push({ key: 'h:' + n.id + ':' + fl.key, from: { type: 'field', id: n.id, key: fl.key }, to: fl.value.ref, kind: n.state === 'garbage' ? 'dead' : 'heap' });
      }));
      const sum = (list) => list.reduce((s, n) => s + n.size, 0);
      const stats = {
        frames: step.frames.length,
        slots: step.frames.reduce((s, f) => s + f.slots.length, 0),
        stackBytes: step.frames.reduce((s, f) => s + f.size, 0),
        heapBytes: sum(live), garbageBytes: sum(garbage),
        liveCount: live.length, garbageCount: garbage.length,
      };
      const v = { index: i, size: this.size, step, frames: step.frames, live, garbage, nodes, links, stats };
      this._cache.set(i, v);
      return v;
    }
  }

  return TimelineView;
});

/* ---- js/core/timeline.js ---- */
/**
 * Timeline: a cursor over a trace plus the garbage-collection policy.
 * Pure and DOM-free. The tracer records only reachable objects per step; the
 * timeline derives which earlier objects are now unreachable ("garbage") and
 * whether they have been reclaimed yet:
 *   - auto GC:   an object is shown as garbage on the step it became unreachable,
 *                and reclaimed on the next step;
 *   - manual GC: garbage accumulates until sweep() runs at the current step.
 * Scrubbing backwards is time travel: earlier steps show what they showed before.
 *
 *   const tl = new Timeline(); tl.load(trace); tl.on('change', ({ index }) => render(tl.view(index)));
 */
JB.module('pg.stackVsHeap.Timeline', (JB) => {
  const TimelineView = JB.require('pg.stackVsHeap.parts.TimelineView');

  class Timeline extends TimelineView {
    constructor(opts) {
      super();
      this.autoGC = !opts || opts.autoGC !== false;
      this.reset();
    }

    reset() {
      this.trace = null; this.steps = []; this.index = 0; this.sweeps = [];
      this._reach = new Map(); this._cache = new Map();
    }

    load(trace) {
      this.reset();
      this.trace = trace;
      this.steps = (trace && trace.steps) || [];
      this.steps.forEach((s, i) => s.order.forEach((id) => {
        if (!this._reach.has(id)) this._reach.set(id, []);
        this._reach.get(id).push(i);
      }));
      this.emit('load', { size: this.size });
      this.emit('change', { index: 0, prev: -1, reason: 'load' });
      return this;
    }

    get size() { return this.steps.length; }
    get atStart() { return this.index <= 0; }
    get atEnd() { return this.index >= this.size - 1; }

    go(i, reason) {
      if (!this.size) return false;
      const next = Math.max(0, Math.min(this.size - 1, i | 0));
      if (next === this.index) return false;
      const prev = this.index;
      this.index = next;
      this.emit('change', { index: next, prev, reason: reason || 'seek' });
      return true;
    }
    next() { return this.go(this.index + 1, 'next'); }
    prev() { return this.go(this.index - 1, 'prev'); }
    first() { return this.go(0, 'first'); }
    last() { return this.go(this.size - 1, 'last'); }

    /** Human paths that reference object `id` in view `v`, e.g. ['person', '#2.person']. */
    static referrers(v, id) {
      const out = [];
      v.frames.forEach((f, fi) => f.slots.forEach((s) => {
        if (s.value.kind === 'ref' && s.value.ref === id) out.push(fi === 0 || fi === v.frames.length - 1 ? s.name : f.name + '.' + s.name);
      }));
      v.nodes.forEach((n) => n.fields.forEach((fl) => { if (fl.value.kind === 'ref' && fl.value.ref === id) out.push('#' + n.id + (n.kind === 'array' ? '[' + fl.key + ']' : '.' + fl.key)); }));
      return out;
    }
  }
  return Timeline;
});

/* ---- js/core/narrator/kit.js ---- */
/** Shared by the parts of narrator.js. */
JB.module('pg.stackVsHeap.parts.NarratorKit', () => {
  const B = (n) => '≈ ' + n + ' B';
  const tag = (n) => '#' + n.id + ' ' + n.label;
  const same = (a, b) => a && b && a.kind === b.kind && (a.kind === 'ref' ? a.ref === b.ref : a.display === b.display && a.type === b.type);
  const list = (xs) => xs.map((x) => '`' + x + '`').join(', ');

  return { B, tag, same, list };
});

/* ---- js/core/narrator/stack.js ---- */
/** What changed on the stack. */
JB.module('pg.stackVsHeap.parts.NarratorStack', (JB) => {
  const Timeline = JB.require('pg.stackVsHeap.Timeline');
  const { list, same, B, tag } = JB.require('pg.stackVsHeap.parts.NarratorKit');

  const escRe = (s) => s.replace(/[$]/g, '\\$');

  class StepStoryStack {
    constructor(prev, cur) { this.prev = prev; this.cur = cur; }

    poppedFrames() {
      // Frames popped since the previous step.
      const curFids = new Set(this.cur.frames.map((f) => f.fid));
      if (this.prev) this.prev.frames.forEach((f) => {
        if (curFids.has(f.fid)) return;
        this.push('pop', 'Frame `' + f.label + '` popped: ' + (f.slots.length ? list(f.slots.map((s) => s.name)) + ' vanish' : 'it is released') + ' instantly. Stack memory needs no garbage collector.');
      });
    }

    changedSlots() {
      // Slot changes in frames that existed before (a newly called frame was narrated above).
      const prevFrames = new Map((this.prev ? this.prev.frames : []).map((f) => [f.fid, f]));
      this.cur.frames.forEach((f) => {
        const pf = prevFrames.get(f.fid);
        if (!pf) return;
        const before = new Map(pf.slots.map((s) => [s.name, s.value]));
        f.slots.forEach((s) => {
          const old = before.get(s.name);
          const v = s.value;
          if (old && same(old, v)) return;
          if (!old) {
            if (v.kind === 'prim') {
              const m = this.step.snippet.match(new RegExp('\\b' + escRe(s.name) + '\\s*=\\s*([A-Za-z_$][\\w$]*)\\s*;?\\s*$'));
              const src = m && f.slots.find((o) => o.name === m[1] && o.name !== s.name);
              this.push('copy-value', src
                ? '`' + s.name + ' = ' + src.name + '` copies the value ' + v.display + ' into a new, independent slot.'
                : '`' + s.name + '` gets a stack slot holding ' + v.display + ' (' + v.type + ', stored by value).');
            } else if (!this.alloc(v.ref, '`' + s.name + '` stores its address')) {
              const others = Timeline.referrers(this.cur, v.ref).filter((r) => r !== s.name);
              this.push('copy-ref', '`' + s.name + '` copies a reference: it now points at #' + v.ref + (others.length ? ', the same object as ' + list(others) : '') + '. No new object was created.');
            }
            return;
          }
          if (v.kind === 'prim' && old.kind === 'prim') this.push('assign', '`' + s.name + '` changed ' + old.display + ' → ' + v.display + '. Other slots keep their own copies.');
          else if (v.kind === 'prim') this.push('drop', '`' + s.name + '` = ' + v.display + ': the reference to #' + old.ref + ' is dropped. The object itself is untouched.');
          else if (!this.alloc(v.ref, '`' + s.name + '` now stores its address')) this.push('repoint', '`' + s.name + '` now points at #' + v.ref + (old.kind === 'ref' ? ' instead of #' + old.ref : '') + '.');
        });
      });
    }

    comparison() {
      // Reference comparisons such as `a === b`.
      const cmp = this.step.snippet.match(/([A-Za-z_$][\w$]*)\s*(===|!==|==|!=)\s*([A-Za-z_$][\w$]*)/);
      if (cmp && this.top) {
        const find = (n) => { for (let k = this.cur.frames.length - 1; k >= 0; k--) { const s = this.cur.frames[k].slots.find((x) => x.name === n); if (s) return s; } return null; };
        const a = find(cmp[1]), b = find(cmp[3]);
        if (a && b && a.value.kind === 'ref' && b.value.kind === 'ref') {
          const na = this.curNodes.get(a.value.ref), nb = this.curNodes.get(b.value.ref);
          const eq = a.value.ref === b.value.ref;
          this.push('compare', '`' + cmp[0] + '` compares addresses, not contents: ' + (na ? na.address : '#' + a.value.ref) + ' vs ' + (nb ? nb.address : '#' + b.value.ref) + ' → ' + ((cmp[2][0] === '!') ? !eq : eq) + '.');
        }
      }
    }

    push(type, text) { return this.events.push({ type, text }); }

    alloc(id, via) {
      const n = this.curNodes.get(id);
      if (!n || this.prevNodes.has(id) || this.narratedAlloc.has(id)) return false;
      this.narratedAlloc.add(id);
      this.push('alloc', 'Allocated ' + tag(n) + ' (' + B(n.size) + ') on the heap at `' + n.address + '`' + (via ? '; ' + via : '') + '.');
      return true;
    }
  }

  return StepStoryStack;
});

/* ---- js/core/narrator/heap.js ---- */
/** What changed on the heap. */
JB.module('pg.stackVsHeap.parts.NarratorHeap', (JB) => {
  const Timeline = JB.require('pg.stackVsHeap.Timeline');
  const { list, same, B, tag } = JB.require('pg.stackVsHeap.parts.NarratorKit');
  const StepStoryStack = JB.require('pg.stackVsHeap.parts.NarratorStack');

  const val = (v) => (v.kind === 'ref' ? '#' + v.ref : v.display);

  class StepStoryHeap extends StepStoryStack {
    heapChanges() {
      // Heap objects: new, mutated, unreachable, reclaimed.
      this.cur.live.forEach((n) => {
        const p = this.prevNodes.get(n.id);
        if (!p) {
          const from = Timeline.referrers(this.cur, n.id);
          this.alloc(n.id, from.length ? 'referenced from ' + list(from) : '');
          return;
        }
        if (p.state !== 'live') return;
        const was = new Map(p.fields.map((f) => [f.key, f.value]));
        const changes = [];
        n.fields.forEach((f) => {
          const o = was.get(f.key);
          const key = n.kind === 'array' ? '[' + f.key + ']' : f.key;
          if (!o) changes.push('added `' + key + '` = ' + val(f.value));
          else if (!same(o, f.value)) changes.push('`' + key + '` ' + val(o) + ' → ' + val(f.value));
          was.delete(f.key);
        });
        was.forEach((o, k) => changes.push('removed `' + k + '`'));
        if (n.label !== p.label && n.kind === 'array') changes.push('length ' + p.label.replace(/\D/g, '') + ' → ' + n.label.replace(/\D/g, ''));
        if (!changes.length) return;
        const refs = Timeline.referrers(this.cur, n.id);
        this.push('mutate', tag(n) + ' mutated in place: ' + changes.slice(0, 4).join(', ') + (changes.length > 4 ? ' …' : '') + '.' + (refs.length > 1 ? ' Every reference sees it: ' + list(refs) + '.' : ''));
      });
    }

    garbage() {
      this.cur.garbage.forEach((n) => {
        const p = this.prevNodes.get(n.id);
        if (p && p.state === 'garbage') return;
        const inbound = Timeline.referrers(this.cur, n.id);
        this.push('unreachable', '#' + n.id + ' is unreachable: no stack slot leads to it' + (inbound.length ? ' (only ' + list(inbound) + ', itself garbage, points at it)' : '') + '. It is eligible for garbage collection.');
      });
      const reclaimed = this.prev ? this.prev.nodes.filter((n) => !this.curNodes.has(n.id) && n.state === 'garbage') : [];
      if (reclaimed.length) this.push('collect', 'GC reclaimed ' + reclaimed.map((n) => '#' + n.id).join(', ') + ' (' + B(reclaimed.reduce((s, n) => s + n.size, 0)) + ').');
    }
  }

  return StepStoryHeap;
});

/* ---- js/core/narrator.js ---- */
/**
 * Narrator: turns the difference between two timeline views into plain-English
 * memory analysis. Pure: (previous view, current view) -> { headline, tone, events }.
 * Text uses `backticks` for code; the UI renders them as <code>.
 *
 * Event types: start call return pop alloc copy-value copy-ref assign drop
 *              repoint mutate unreachable collect compare info error limit
 */
JB.module('pg.stackVsHeap.narrator', (JB) => {
  const { list, B } = JB.require('pg.stackVsHeap.parts.NarratorKit');
  const StepStoryHeap = JB.require('pg.stackVsHeap.parts.NarratorHeap');

  function nodeMap(v) { const m = new Map(); if (v) v.nodes.forEach((n) => m.set(n.id, n)); return m; }

  function describe(prev, cur) { return new StepStory(prev, cur).run(); }

  /** Turns the difference between two views into sentences. */
  class StepStory extends StepStoryHeap {
    run() {
      this.step = this.cur.step;
      this.events = [];
      this.prevNodes = nodeMap(this.prev);
      this.curNodes = nodeMap(this.cur);
      this.narratedAlloc = new Set();
      this.top = this.cur.frames[this.cur.frames.length - 1];
      let headline, tone = 'info';

      if (this.step.kind === 'start') {
        headline = 'Program start: the global frame is pushed onto the stack';
        const fns = this.cur.frames[0] ? this.cur.frames[0].slots.filter((s) => s.value.kind === 'ref') : [];
        if (fns.length) this.push('info', 'Function declarations are hoisted: ' + list(fns.map((s) => s.name)) + (fns.length > 1 ? ' already point to function objects' : ' already points to a function object') + ' on the heap.');
        this.push('info', '`let` and `const` bindings get no slot until their line runs (the temporal dead zone).');
        return { headline, tone, events: this.events };
      }
      if (this.step.kind === 'error') {
        headline = this.step.error.name + ': ' + this.step.error.message;
        this.push('error', 'Execution stopped' + (this.step.line ? ' on line ' + this.step.line : '') + '. Memory is shown as it was when the error was thrown.');
        return { headline, tone: 'error', events: this.events };
      }
      if (this.step.kind === 'call') {
        headline = 'Call `' + this.top.label + '`: a new frame is pushed';
        this.top.slots.forEach((s) => {
          if (s.value.kind === 'ref') this.push('copy-ref', 'Parameter `' + s.name + '` receives a copy of the reference to #' + s.value.ref + '. The object itself is not copied.');
          else this.push('copy-value', 'Parameter `' + s.name + '` gets its own slot holding ' + s.value.display + ' (a copy of the argument).');
        });
        if (!this.top.slots.length) this.push('info', 'The frame starts empty; locals appear as their lines run.');
      } else if (this.step.kind === 'return') {
        const rv = this.step.returnValue;
        headline = '`' + this.top.name + '` returns ' + (rv.kind === 'ref' ? 'a reference to #' + rv.ref : rv.display);
        this.push('pop', 'Its frame (' + (this.top.slots.length ? list(this.top.slots.map((s) => s.name)) : 'no locals') + ') is about to be popped.' + (rv.kind === 'ref' ? ' The returned reference keeps #' + rv.ref + ' alive.' : ''));
      } else {
        headline = 'Line ' + this.step.line + ': `' + this.step.snippet + '`';
      }
      this.poppedFrames();
      this.changedSlots();
      this.comparison();
      this.heapChanges();
      this.garbage();

      if (this.cur.index === this.cur.size - 1 && this.cur.garbage.length) this.push('info', 'This is the last step. Run the garbage collector (G) to watch it reclaim the unreachable blocks.');
      if (!this.events.length) this.push('info', this.step.kind === 'stmt' ? 'No memory changed: this statement only read values.' : 'No memory changed.');
      if (this.events.some((e) => e.type === 'unreachable')) tone = 'warn';
      return { headline, tone, events: this.events };
    }
  }

  /** Narrative for a manual GC sweep. */
  function sweep(objects) {
    const bytes = objects.reduce((s, n) => s + n.size, 0);
    return { headline: 'Garbage collector ran: mark, then sweep', tone: 'success', events: [
      { type: 'info', text: 'Mark: starting from the roots (every stack slot), follow each reference and mark what is reachable.' },
      { type: 'collect', text: 'Sweep: reclaimed ' + objects.map((n) => '#' + n.id).join(', ') + ' (' + B(bytes) + ') because nothing reachable points at them.' },
    ] };
  }

  return { describe, sweep };
});

/* ---- js/core/layout.js ---- */
/**
 * Heap layout: deterministic positions for heap cards. Pure (numbers in, numbers out).
 *   - wide enough: one column per reference depth (stack -> depth 1 -> depth 2 ...),
 *     so arrows read left to right like the object graph;
 *   - too narrow (or opts.mode === 'masonry'): masonry in (depth, id) order into as many columns as fit.
 * Within a column, cards keep allocation order, so layouts are stable step to step.
 *
 *   layout(nodes, { width: 600, heights: { 1: 90 } }) -> { pos: { 1: { x, y } }, width, height, columns, mode }
 */
JB.module('pg.stackVsHeap.layout', (JB) => {
  const config = JB.require('pg.stackVsHeap.config');

  function columnsFor(width, cardWidth, gapX, pad) {
    return Math.max(1, Math.floor((width - 2 * pad + gapX) / (cardWidth + gapX)));
  }

  function layout(nodes, opts) {
    const o = Object.assign({ width: 600, heights: {}, defaultHeight: 96 }, config.layout, opts);
    const cw = o.cardWidth, pad = o.pad;
    const cols = columnsFor(o.width, cw, o.gapX, pad);
    const sorted = nodes.slice().sort((a, b) => (a.depth || 1) - (b.depth || 1) || a.id - b.id);
    const maxDepth = sorted.reduce((m, n) => Math.max(m, n.depth || 1), 1);
    const colY = new Array(cols).fill(pad);
    const pos = {};
    const h = (n) => o.heights[n.id] || o.defaultHeight;
    const mode = o.mode === 'masonry' || maxDepth > cols ? 'masonry' : 'depth';
    sorted.forEach((n) => {
      let c;
      if (mode === 'depth') c = (n.depth || 1) - 1;
      else { c = 0; for (let k = 1; k < cols; k++) if (colY[k] < colY[c] - 0.5) c = k; }
      pos[n.id] = { x: pad + c * (cw + o.gapX), y: colY[c] };
      colY[c] += h(n) + o.gapY;
    });
    const used = mode === 'depth' ? maxDepth : Math.min(cols, sorted.length);
    return { pos, width: pad * 2 + used * cw + Math.max(0, used - 1) * o.gapX, height: Math.max(...colY) - o.gapY + pad, columns: cols, mode };
  }

  /** Keep a dragged card inside the canvas. */
  function clampPos(p, size, bounds) {
    return { x: Math.max(0, Math.min(bounds.width - size.width, p.x)), y: Math.max(0, Math.min(Math.max(bounds.height, p.y + size.height) - size.height, p.y)) };
  }

  return { layout, columnsFor, clampPos };
});

/* ---- js/ui/tween.js ---- */
/**
 * NumberTween: smoothly counts a readout from its current value to a new one
 * on the shared ticker (instant under prefers-reduced-motion).
 *   const t = new NumberTween(el, { format: (v) => v + ' B' }).mount(); t.set(128);
 */
JB.module('pg.stackVsHeap.NumberTween', (JB) => {
  const Component = JB.require('core.Component');
  const { ease } = JB.require('math');

  class NumberTween extends Component {
    static defaults = { duration: 480, format: (v) => String(Math.round(v)) };

    init() { this.value = 0; this.stop = null; this.render(0); this.addCleanup(() => this.stop && this.stop()); }

    render(v) { this.el.textContent = this.opts.format(v); }

    set(target) {
      if (this.stop) { this.stop(); this.stop = null; }
      const from = this.value;
      this.value = target;
      if (from === target || JB.dom.prefersReducedMotion()) { this.render(target); return; }
      JB.dom.replay(this.el, 'svh-tick');
      const t0 = performance.now();
      this.stop = JB.core.ticker.add(() => {
        const t = Math.min(1, (performance.now() - t0) / this.opts.duration);
        this.render(from + (target - from) * ease.outCubic(t));
        if (t >= 1 && this.stop) { this.stop(); this.stop = null; }
      });
    }
  }
  return NumberTween;
});

/* ---- js/ui/code-editor/paint.js ---- */
/** Highlighted code and line bands. */
JB.module('pg.stackVsHeap.parts.CodeEditorPaint', (JB) => {
  const Component = JB.require('core.Component');
  const { tokenize } = JB.require('pg.stackVsHeap.lexer');
  const { esc } = JB.require('dom');

  const CLS = { keyword: 'tk-k', literal: 'tk-l', string: 'tk-s', template: 'tk-s', number: 'tk-n', comment: 'tk-c', regex: 'tk-r', punct: 'tk-p' };

  /** Highlighted HTML for a source string (exported for tests via the class). */
  function highlight(src) {
    const toks = tokenize(src);
    return toks.map((t, i) => {
      let cls = CLS[t.type];
      if (t.type === 'ident') {
        let j = i + 1; while (toks[j] && toks[j].type === 'space') j++;
        if (toks[j] && toks[j].value === '(') cls = 'tk-f';
      }
      return cls ? '<span class="' + cls + '">' + esc(t.value) + '</span>' : esc(t.value);
    }).join('');
  }

  class CodeEditorPaint extends Component {
    lineHeight() { return parseFloat(getComputedStyle(this.ta).lineHeight) || 20; }
    padTop() { return parseFloat(getComputedStyle(this.ta).paddingTop) || 0; }

    paint() {
      const src = this.ta.value;
      this.code.innerHTML = highlight(src) + '\n';
      const n = src.split('\n').length;
      if (n !== this._lines) {
        this._lines = n;
        let html = '';
        for (let i = 1; i <= n; i++) html += '<div data-line="' + i + '">' + i + '</div>';
        this.gutter.innerHTML = html;
      }
      this.markGutter();
      this.sync();
    }

    sync() {
      const x = this.ta.scrollLeft, y = this.ta.scrollTop;
      this.layer.style.transform = 'translate(' + -x + 'px,' + -y + 'px)';
      this.gutter.style.transform = 'translateY(' + -y + 'px)';
    }

    markGutter() {
      this.gutter.querySelectorAll('.on, .err').forEach((d) => d.classList.remove('on', 'err'));
      if (this.active) for (let l = this.active.line; l <= this.active.end; l++) { const d = this.gutter.children[l - 1]; if (d) d.classList.add(this.active.tone === 'error' ? 'err' : 'on'); }
    }

    /** Highlight lines [line, end] as the statement that just ran; scroll it into view if hidden. */
    setActive(line, end, tone) {
      if (!line) { this.clearActive(); return; }
      end = Math.max(line, end || line);
      const lh = this.lineHeight();
      this.active = { line, end, tone: tone || 'run' };
      this.band.hidden = false;
      this.band.classList.toggle('is-error', tone === 'error');
      this.band.style.top = (this.padTop() + (line - 1) * lh) + 'px';
      this.band.style.height = ((end - line + 1) * lh) + 'px';
      JB.dom.replay(this.band, 'svh-band-in');
      this.markGutter();
      this.reveal(line, end);
    }

    clearActive() { this.active = null; this.band.hidden = true; this.markGutter(); }
    clearError() { if (this.active && this.active.tone === 'error') this.clearActive(); }

    /** Monaco's revealLineInCenterIfOutsideViewport, for a textarea. */
    reveal(line, end) {
      const lh = this.lineHeight(), top = this.padTop() + (line - 1) * lh, bottom = this.padTop() + end * lh;
      const view = this.ta.clientHeight;
      if (top < this.ta.scrollTop || bottom > this.ta.scrollTop + view) {
        this.ta.scrollTo({ top: Math.max(0, top - view / 2 + lh), behavior: JB.dom.prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }
  }

  return { CodeEditorPaint, highlight };
});

/* ---- js/ui/code-editor.js ---- */
/**
 * CodeEditor: a dependency-free code editor. A real <textarea> (native undo,
 * selection, mobile keyboards, screen readers) sits over a syntax-highlighted
 * <pre> that scrolls in lockstep, with a line-number gutter and animated
 * "current statement" / "error" bands.
 *
 *   const ed = new CodeEditor(el).mount();  ed.value = 'let a = 1;';  ed.setActive(1, 1);
 * Emits: 'input' (user edits).
 * Keys: Tab / Shift+Tab indent / outdent, Enter keeps indentation,
 *       Esc then Tab moves focus out (so the editor is never a keyboard trap).
 */
JB.module('pg.stackVsHeap.CodeEditor', (JB) => {
  const { highlight } = JB.require('pg.stackVsHeap.parts.CodeEditorPaint');
  const CodeEditorPaint = JB.require('pg.stackVsHeap.parts.CodeEditorPaint').CodeEditorPaint;

  class CodeEditor extends CodeEditorPaint {
    static defaults = { label: 'JavaScript source code', indent: '  ' };

    init() {
      this.el.classList.add('svh-editor');
      this.el.innerHTML =
        '<div class="svh-gutter" aria-hidden="true"><div class="svh-gutter-in"></div></div>' +
        '<div class="svh-code">' +
          '<div class="svh-layer" aria-hidden="true"><div class="svh-band" hidden></div><pre class="svh-hl"><code></code></pre></div>' +
          '<textarea class="svh-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea>' +
        '</div>';
      this.ta = this.el.querySelector('.svh-ta');
      this.ta.setAttribute('aria-label', this.opts.label);
      this.code = this.el.querySelector('.svh-hl code');
      this.layer = this.el.querySelector('.svh-layer');
      this.gutter = this.el.querySelector('.svh-gutter-in');
      this.band = this.el.querySelector('.svh-band');
      this.escArmed = false;
      this.active = null;
      this.listen(this.ta, 'input', () => { this.paint(); this.emit('input', this.value); });
      this.listen(this.ta, 'scroll', () => this.sync(), { passive: true });
      this.listen(this.ta, 'keydown', (e) => this.onKey(e));
      this.listen(this.ta, 'blur', () => { this.escArmed = false; });
      this.listen(this.gutter, 'click', (e) => { const n = e.target.closest('[data-line]'); if (n) this.emit('gutter', +n.dataset.line); });
      this.paint();
    }

    get value() { return this.ta.value; }
    set value(v) { this.ta.value = String(v == null ? '' : v); this.ta.scrollTop = 0; this.ta.scrollLeft = 0; this.clearError(); this.paint(); }

    focus() { this.ta.focus(); }

    insert(text) {
      // execCommand keeps the native undo stack; setRangeText is the fallback.
      if (!(document.execCommand && document.execCommand('insertText', false, text))) {
        this.ta.setRangeText(text, this.ta.selectionStart, this.ta.selectionEnd, 'end');
        this.ta.dispatchEvent(new Event('input'));
      }
    }

    onKey(e) {
      const ta = this.ta, ind = this.opts.indent;
      if (e.key === 'Escape') { this.escArmed = true; return; }
      if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (this.escArmed) { this.escArmed = false; return; }       // let focus move on
        e.preventDefault();
        const s = ta.selectionStart, v = ta.value;
        const ls = v.lastIndexOf('\n', s - 1) + 1;
        if (e.shiftKey) {
          const n = v.slice(ls, ls + ind.length).match(/^ */)[0].length;
          if (n) { ta.setSelectionRange(ls, ls + n); this.insert(''); ta.setSelectionRange(Math.max(ls, s - n), Math.max(ls, s - n)); }
        } else this.insert(ind);
        return;
      }
      this.escArmed = false;
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        const s = ta.selectionStart, v = ta.value;
        const ls = v.lastIndexOf('\n', s - 1) + 1;
        const lead = v.slice(ls, s).match(/^[ \t]*/)[0];
        const extra = /[{[(]\s*$/.test(v.slice(ls, s)) ? ind : '';
        e.preventDefault();
        this.insert('\n' + lead + extra);
      }
    }
  }
  CodeEditor.highlight = highlight;
  return CodeEditor;
});

/* ---- js/ui/stack-view/slots.js ---- */
/** Slots of a frame. */
JB.module('pg.stackVsHeap.parts.StackViewSlots', (JB) => {
  const Component = JB.require('core.Component');
  const { h, replay } = JB.require('dom');

  const sig = (v) => (v.kind === 'ref' ? 'r' + v.ref : v.type + ':' + v.display);

  class StackViewSlots extends Component {
    addr(ref, nodesById) { const n = nodesById && nodesById.get(ref); return n ? '→ ' + n.address : '→ #' + ref; }

    createFrame(f, i) {
      const el = h('section', { class: 'svh-frame' + (i === 0 ? ' is-global' : ''), dataset: { fid: f.fid }, 'aria-label': 'Frame ' + f.label },
        h('header', { class: 'svh-frame-head' },
          h('i', { class: 'fa-solid ' + (i === 0 ? 'fa-globe' : 'fa-layer-group'), 'aria-hidden': 'true' }),
          h('span', { class: 'svh-frame-name' }, i === 0 ? 'global' : f.label),
          h('span', { class: 'svh-frame-meta jb-mono', 'data-tip': 'Frame size: 16 B header + 8 B per slot', 'data-tip-pos': 'up' })),
        h('ol', { class: 'svh-slots', role: 'list' }),
        h('div', { class: 'svh-ret', hidden: true }, h('span', null, 'return'), h('b', { class: 'jb-mono' }), h('i', { class: 'svh-port', 'aria-hidden': 'true' })));
      return { el, slots: new Map() };
    }

    updateSlots(rec, f, nodesById) {
      const list = rec.el.querySelector('.svh-slots');
      let fresh = 0;
      f.slots.forEach((s, k) => {
        let row = rec.slots.get(s.name);
        const v = s.value;
        if (!row) {
          row = h('li', { class: 'svh-slot', dataset: { name: s.name }, tabindex: '-1' },
            h('span', { class: 'svh-slot-id' }, h('b', { class: 'jb-mono' }, s.name), h('small', { class: 'jb-mono' }, s.address)),
            h('span', { class: 'svh-val jb-mono' }),
            h('i', { class: 'svh-port', 'aria-hidden': 'true' }));
          rec.slots.set(s.name, row);
          list.appendChild(row);
          row.style.setProperty('--d', (fresh++ * 45) + 'ms');
          row.classList.add('svh-slot-in');
          row._sig = null;
        }
        if (list.children[k] !== row) list.insertBefore(row, list.children[k] || null);
        const next = sig(v);
        if (row._sig !== next) {
          const changed = row._sig !== null;
          row._sig = next;
          row.className = 'svh-slot ' + (v.kind === 'ref' ? 'is-ref' : 'is-prim') + (row.classList.contains('svh-slot-in') ? ' svh-slot-in' : '');
          row.dataset.ref = v.kind === 'ref' ? v.ref : '';
          row.tabIndex = v.kind === 'ref' ? 0 : -1;
          const val = row.querySelector('.svh-val');
          val.className = 'svh-val jb-mono ' + (v.kind === 'ref' ? 't-ref' : 't-' + v.type);
          val.textContent = v.kind === 'ref' ? this.addr(v.ref, nodesById) : v.display;
          row.setAttribute('aria-label', s.name + ' = ' + (v.kind === 'ref' ? 'reference to object #' + v.ref : v.display));
          row.title = v.kind === 'ref' ? 'Reference: this slot stores the address of heap object #' + v.ref : 'Primitive ' + v.type + ' stored by value';
          if (changed) { replay(val, 'jb-anim-pop'); replay(row, 'svh-flash'); }
        }
      });
      const names = new Set(f.slots.map((s) => s.name));
      rec.slots.forEach((row, name) => { if (!names.has(name)) { rec.slots.delete(name); row.remove(); } });
    }
  }

  return StackViewSlots;
});

/* ---- js/ui/stack-view.js ---- */
/**
 * StackView: renders call frames (newest on top) and their slots, keyed so a
 * step only animates what changed: frames push in / pop out, new slots rise in
 * with a stagger, changed values pop. Reference slots expose a "port" that the
 * ArrowLayer draws pointers from.
 * Emits: 'hover' ({ ref } | null).
 */
JB.module('pg.stackVsHeap.StackView', (JB) => {
  const { replay, prefersReducedMotion } = JB.require('dom');
  const StackViewSlots = JB.require('pg.stackVsHeap.parts.StackViewSlots');

  class StackView extends StackViewSlots {
    init() {
      this.frames = new Map();
      this.listen(this.el, 'pointerover', '.svh-slot.is-ref, .svh-ret', (e, el) => this.emit('hover', { ref: +el.dataset.ref }));
      this.listen(this.el, 'pointerout', '.svh-slot.is-ref, .svh-ret', () => this.emit('hover', null));
      this.listen(this.el, 'focusin', '.svh-slot.is-ref', (e, el) => this.emit('hover', { ref: +el.dataset.ref }));
      this.listen(this.el, 'focusout', '.svh-slot.is-ref', () => this.emit('hover', null));
    }

    render(view, nodesById) {
      const frames = view ? view.frames : [];
      const keep = new Set(frames.map((f) => f.fid));
      this.frames.forEach((rec, fid) => { if (!keep.has(fid)) { this.frames.delete(fid); this.leave(rec.el); } });
      const ret = view && view.step.returnValue;
      frames.forEach((f, i) => {
        let rec = this.frames.get(f.fid);
        if (!rec) { rec = this.createFrame(f, i); this.frames.set(f.fid, rec); this.el.appendChild(rec.el); if (i > 0 && !prefersReducedMotion()) rec.el.classList.add('svh-push'); }
        rec.el.classList.toggle('is-top', i === frames.length - 1 && frames.length > 1);
        rec.el.querySelector('.svh-frame-meta').textContent = f.size + ' B';
        this.updateSlots(rec, f, nodesById);
        const r = rec.el.querySelector('.svh-ret');
        const isRet = !!ret && i === frames.length - 1;
        r.hidden = !isRet;
        if (isRet) {
          r.classList.toggle('is-ref', ret.kind === 'ref');
          r.dataset.ref = ret.kind === 'ref' ? ret.ref : '';
          r.querySelector('b').textContent = ret.kind === 'ref' ? this.addr(ret.ref, nodesById) : ret.display;
          replay(r, 'jb-anim-pop');
        }
      });
      this.el.classList.toggle('is-empty', !frames.length);
    }

    leave(el) {
      if (prefersReducedMotion() || typeof el.animate !== 'function') { el.remove(); return; }
      el.classList.add('is-leaving');
      const a = el.animate([{ opacity: 1, transform: 'none', maxHeight: el.offsetHeight + 'px' }, { opacity: 0, transform: 'translateY(-14px) scale(.96)', maxHeight: '0px', marginBottom: '-8px' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      a.onfinish = () => el.remove();
      this.later(() => el.remove(), 600);
    }

    /** Element a pointer starts from: a slot's port or the return chip's port. */
    port(from) {
      const frame = this.el.querySelector('.svh-frame[data-fid="' + from.fid + '"]:not(.is-leaving)');
      if (!frame) return null;
      if (from.type === 'return') return frame.querySelector('.svh-ret:not([hidden]) .svh-port');
      const row = frame.querySelector('.svh-slot[data-name="' + CSS.escape(from.name) + '"]');
      return row && row.querySelector('.svh-port');
    }

    highlight(ref) {
      this.el.querySelectorAll('.svh-slot.is-hl, .svh-ret.is-hl').forEach((r) => r.classList.remove('is-hl'));
      if (ref == null) return;
      this.el.querySelectorAll('.svh-slot.is-ref[data-ref="' + ref + '"], .svh-ret.is-ref[data-ref="' + ref + '"]').forEach((r) => r.classList.add('is-hl'));
    }

    clear() { this.frames.forEach((rec) => rec.el.remove()); this.frames.clear(); }
  }
  return StackView;
});

/* ---- js/ui/heap-view/cards.js ---- */
/** Cards: creating and filling them. */
JB.module('pg.stackVsHeap.parts.HeapViewCards', (JB) => {
  const Component = JB.require('core.Component');
  const { h, replay } = JB.require('dom');

  const valSig = (v) => (v.kind === 'ref' ? 'r' + v.ref : v.type + ':' + v.display);
  const ICON = { array: 'fa-list-ol', function: 'fa-code', class: 'fa-shapes', map: 'fa-table-list', set: 'fa-circle-nodes', date: 'fa-clock', object: 'fa-cube' };

  class HeapViewCards extends Component {
    create(n) {
      return h('div', { class: 'svh-obj k-' + n.kind, dataset: { id: n.id }, tabindex: '0', role: 'button' },
        h('div', { class: 'svh-obj-head' },
          h('i', { class: 'fa-solid ' + (ICON[n.kind] || ICON.object), 'aria-hidden': 'true' }),
          h('b', { class: 'svh-obj-label' }),
          h('span', { class: 'svh-obj-id jb-mono' }, '#' + n.id)),
        h('div', { class: 'svh-obj-addr jb-mono' }),
        h('ul', { class: 'svh-fields', role: 'list' }),
        h('div', { class: 'svh-obj-foot' }));
    }

    update(card, n) {
      const fields = n.fields.slice(0, this.opts.cardFields);
      const hidden = n.fields.length - fields.length + (n.more || 0);
      const sigNow = n.label + '|' + n.state + '|' + fields.map((f) => f.key + '=' + valSig(f.value)).join(',') + '|' + hidden;
      if (card._sig === sigNow) return;
      const prevVals = card._vals || new Map();
      card._sig = sigNow;
      card.classList.toggle('is-garbage', n.state === 'garbage');
      card.querySelector('.svh-obj-label').textContent = n.label;
      card.querySelector('.svh-obj-addr').textContent = n.state === 'garbage' ? 'unreachable · ' + n.address : n.address;
      card.querySelector('.svh-obj-foot').textContent = '≈ ' + n.size + ' B' + (hidden ? ' · +' + hidden + ' more' : '');
      card.setAttribute('aria-label', 'Heap object #' + n.id + ', ' + n.label + ' at ' + n.address + (n.state === 'garbage' ? ', unreachable' : '') + '. Press Enter to inspect, Shift+Arrows to move.');
      const ul = card.querySelector('.svh-fields');
      ul.textContent = '';
      const vals = new Map();
      fields.forEach((f) => {
        const v = f.value;
        const li = h('li', { class: v.kind === 'ref' ? 'is-ref' : '', dataset: { key: f.key } },
          h('span', { class: 'k jb-mono' }, n.kind === 'array' || n.kind === 'set' ? '[' + f.key + ']' : f.key),
          h('span', { class: 'v jb-mono ' + (v.kind === 'ref' ? 't-ref' : 't-' + v.type) }, v.kind === 'ref' ? '#' + v.ref : v.display),
          v.kind === 'ref' ? h('i', { class: 'svh-port', 'aria-hidden': 'true' }) : null);
        ul.appendChild(li);
        const s = valSig(v);
        vals.set(f.key, s);
        if (prevVals.size && prevVals.get(f.key) !== s) { li.classList.add('svh-changed'); replay(li.querySelector('.v'), 'jb-anim-pop'); }
      });
      if (!fields.length) ul.appendChild(h('li', { class: 'is-none' }, h('span', { class: 'k' }, n.kind === 'function' || n.kind === 'class' ? 'code + scope' : 'no fields')));
      card._vals = vals;
      if (prevVals.size && n.state === 'garbage' && !card._wasGarbage) replay(card, 'svh-orphan');
      card._wasGarbage = n.state === 'garbage';
    }

    card(id) { const c = this.cards.get(id); return c && !c.classList.contains('svh-collect') ? c : null; }
    fieldPort(id, key) { const c = this.card(id); return c && c.querySelector('li[data-key="' + CSS.escape(key) + '"] .svh-port'); }
  }

  return HeapViewCards;
});

/* ---- js/ui/heap-view/drag.js ---- */
/** Placing and moving cards. */
JB.module('pg.stackVsHeap.parts.HeapViewDrag', (JB) => {
  const { replay, prefersReducedMotion } = JB.require('dom');
  const { clampPos } = JB.require('pg.stackVsHeap.layout');
  const HeapViewCards = JB.require('pg.stackVsHeap.parts.HeapViewCards');

  class HeapViewDrag extends HeapViewCards {
    /** Move cards to `layout.pos` (pinned cards stay where the user left them). */
    place(layout) {
      this.bounds = { width: this.el.clientWidth, height: layout.height };
      let maxY = layout.height;
      this.cards.forEach((card, id) => {
        const p = this.pinned.get(id) || layout.pos[id];
        if (!p) return;
        this.pos.set(id, p);
        card.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
        maxY = Math.max(maxY, p.y + card.offsetHeight + 16);
        if (card.classList.contains('is-new')) {
          void card.offsetWidth; // commit the position while transitions are off, so new cards appear in place
          card.classList.remove('is-new');
          if (!prefersReducedMotion()) replay(card, 'svh-alloc');
        }
      });
      this.el.style.height = maxY + 'px';
    }

    collect(card) {
      if (prefersReducedMotion()) { card.remove(); return; }
      card.classList.add('svh-collect');
      card.style.pointerEvents = 'none';
      this.later(() => card.remove(), 520);
    }

    setPos(id, p) {
      const card = this.cards.get(id);
      if (!card) return;
      const q = clampPos(p, { width: card.offsetWidth, height: card.offsetHeight }, { width: this.el.clientWidth, height: this.el.clientHeight });
      this.pinned.set(id, q);
      this.pos.set(id, q);
      card.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
      const need = q.y + card.offsetHeight + 16;
      if (need > this.el.clientHeight) this.el.style.height = need + 'px';
      this.emit('move', id);
    }

    onDown(e, card) {
      if (e.button !== 0) return;
      const id = +card.dataset.id;
      const start = this.pos.get(id) || { x: 0, y: 0 };
      const sx = e.clientX, sy = e.clientY;
      let moved = false;
      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        if (!moved) { moved = true; this.drag = id; card.classList.add('is-dragging'); try { card.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
        ev.preventDefault();
        this.setPos(id, { x: start.x + dx, y: start.y + dy });
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        card.classList.remove('is-dragging');
        this.drag = null;
        if (!moved) this.emit('select', id);
        else this.emit('dragend', id);
      };
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    }

    onKey(e, card) {
      const id = +card.dataset.id;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.emit('select', id); return; }
      const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
      if (d && e.shiftKey) {
        e.preventDefault(); e.stopPropagation();
        const p = this.pos.get(id) || { x: 0, y: 0 };
        this.setPos(id, { x: p.x + d[0], y: p.y + d[1] });
        this.emit('dragend', id);
      }
    }
  }

  return HeapViewDrag;
});

/* ---- js/ui/heap-view.js ---- */
/**
 * HeapView: one card per heap block, absolutely positioned on a canvas.
 * Two-phase render so layout stays pure: sync(nodes) creates/updates cards and
 * returns their measured heights, then place(positions) moves them (CSS
 * transitions animate the moves). Allocation pops in, unreachable blocks turn
 * dashed, reclaimed blocks dissolve.
 * Cards can be dragged (pointer) or nudged with Shift+Arrow keys; positions are
 * pinned until tidy() is called.
 * Emits: 'hover' (id | null), 'select' (id), 'move' (id) while dragging.
 */
JB.module('pg.stackVsHeap.HeapView', (JB) => {
  const { h } = JB.require('dom');
  const HeapViewDrag = JB.require('pg.stackVsHeap.parts.HeapViewDrag');

  class HeapView extends HeapViewDrag {
    static defaults = { cardFields: 6 };

    init() {
      this.cards = new Map();
      this.pinned = new Map();
      this.pos = new Map();
      this.selected = null;
      this.empty = h('div', { class: 'jb-empty svh-heap-empty' }, h('i', { class: 'fa-solid fa-box-open', 'aria-hidden': 'true' }), h('span', null, 'Heap is empty: no objects allocated yet.'));
      this.el.appendChild(this.empty);
      this.listen(this.el, 'pointerdown', '.svh-obj', (e, card) => this.onDown(e, card));
      this.listen(this.el, 'pointerover', '.svh-obj', (e, card) => { if (!this.drag) this.emit('hover', +card.dataset.id); });
      this.listen(this.el, 'pointerout', '.svh-obj', (e, card) => { if (!card.contains(e.relatedTarget) && !this.drag) this.emit('hover', null); });
      this.listen(this.el, 'focusin', '.svh-obj', (e, card) => this.emit('hover', +card.dataset.id));
      this.listen(this.el, 'focusout', '.svh-obj', () => this.emit('hover', null));
      this.listen(this.el, 'keydown', '.svh-obj', (e, card) => this.onKey(e, card));
    }

    /** Create / update cards for `nodes`; returns { id: height } for the layout. */
    sync(nodes) {
      const want = new Set(nodes.map((n) => n.id));
      this.cards.forEach((card, id) => { if (!want.has(id)) { this.cards.delete(id); this.pos.delete(id); this.pinned.delete(id); this.collect(card); } });
      const heights = {};
      nodes.forEach((n, i) => {
        let card = this.cards.get(n.id);
        if (!card) {
          card = this.create(n);
          this.cards.set(n.id, card);
          this.el.appendChild(card);
          card.classList.add('is-new');
          card.style.setProperty('--d', Math.min(i * 40, 240) + 'ms');
        }
        this.update(card, n);
        heights[n.id] = card.offsetHeight;
      });
      this.empty.hidden = nodes.length > 0;
      return heights;
    }

    select(id) {
      this.selected = id;
      this.cards.forEach((c, cid) => c.classList.toggle('is-selected', cid === id));
    }

    highlight(ids) { this.cards.forEach((c, id) => c.classList.toggle('is-hl', !!ids && ids.has(id))); }

    tidy() { const n = this.pinned.size; this.pinned.clear(); return n; }

    clear() { this.cards.forEach((c) => c.remove()); this.cards.clear(); this.pos.clear(); this.pinned.clear(); this.empty.hidden = false; this.el.style.height = ''; }
  }
  return HeapView;
});

/* ---- js/ui/arrow-layer/route.js ---- */
/** The curve of one pointer. */
JB.module('pg.stackVsHeap.parts.ArrowLayerRoute', () => {
  /** Pure: cubic path + arrowhead for a pointer from point `a` to box `b` (exported for tests). */
  function route(a, b, srcBox) {
    const headY = b.top + Math.min(17, b.height / 2);
    let x2, y2, c1, c2;
    if (srcBox && srcBox.left === b.left && srcBox.top === b.top) {           // self reference
      x2 = b.right; y2 = b.top + 12;
      c1 = [a.x + 46, a.y]; c2 = [x2 + 46, y2];
    } else if (b.left >= a.x + 12) {                                          // target to the right
      x2 = b.left; y2 = headY;
      const dx = Math.max(28, (x2 - a.x) / 2);
      c1 = [a.x + dx, a.y]; c2 = [x2 - dx, y2];
    } else if (srcBox && b.right <= srcBox.left + 4) {                        // target to the left: leave from the left edge
      const sx = srcBox.left;
      x2 = b.right; y2 = headY;
      const dx = Math.max(28, (sx - x2) / 2);
      return finish([sx, a.y], [sx - dx, a.y], [x2 + dx, y2], [x2, y2]);
    } else if (!srcBox && b.top > a.y + 8) {                                  // stack slot above the heap (stacked mobile layout)
      x2 = Math.min(Math.max(a.x - 10, b.left + 18), b.right - 18); y2 = b.top;
      const dy = Math.max(30, (y2 - a.y) / 2);
      c1 = [a.x + 36, a.y + 4]; c2 = [x2, y2 - dy];
    } else {                                                                  // above / overlapping: loop round the right
      x2 = b.right; y2 = headY;
      const out = Math.max(a.x, b.right) + 52;
      c1 = [out, a.y]; c2 = [out, y2];
    }
    return finish([a.x, a.y], c1, c2, [x2, y2]);
  }

  function finish(p0, c1, c2, p3) {
    const r = (n) => Math.round(n * 10) / 10;
    const d = 'M' + r(p0[0]) + ' ' + r(p0[1]) + ' C' + r(c1[0]) + ' ' + r(c1[1]) + ' ' + r(c2[0]) + ' ' + r(c2[1]) + ' ' + r(p3[0]) + ' ' + r(p3[1]);
    let ux = p3[0] - c2[0], uy = p3[1] - c2[1];
    const len = Math.hypot(ux, uy) || 1; ux /= len; uy /= len;
    const s = 7, w = 4.2;
    const bx = p3[0] - ux * s, by = p3[1] - uy * s;
    const head = 'M' + r(p3[0]) + ' ' + r(p3[1]) + ' L' + r(bx - uy * w) + ' ' + r(by + ux * w) + ' L' + r(bx + uy * w) + ' ' + r(by - ux * w) + ' Z';
    return { d, head, end: p3 };
  }

  return { route };
});

/* ---- js/ui/arrow-layer/draw.js ---- */
/** Drawing every pointer. */
JB.module('pg.stackVsHeap.parts.ArrowLayerDraw', (JB) => {
  const Component = JB.require('core.Component');
  const { route } = JB.require('pg.stackVsHeap.parts.ArrowLayerRoute');

  const NS = 'http://www.w3.org/2000/svg';

  class ArrowLayerDraw extends Component {
    draw() {
      const c = this.content.getBoundingClientRect();
      const w = this.content.clientWidth, hgt = this.content.scrollHeight;   // clientWidth: never feed the svg's own width back
      this.el.setAttribute('width', w); this.el.setAttribute('height', hgt);
      this.el.setAttribute('viewBox', '0 0 ' + w + ' ' + hgt);
      const rel = (r) => ({ left: r.left - c.left, top: r.top - c.top, right: r.right - c.left, bottom: r.bottom - c.top, width: r.width, height: r.height });
      const seen = new Set();
      const reduce = JB.dom.prefersReducedMotion();
      this.links.forEach((link) => {
        const ends = this.resolve(link);
        if (!ends || !ends.from || !ends.to) return;
        const pr = ends.from.getBoundingClientRect();
        if (!pr.width && !pr.height) return;
        const a = { x: pr.left + pr.width / 2 - c.left, y: pr.top + pr.height / 2 - c.top };
        const geo = route(a, rel(ends.to.getBoundingClientRect()), ends.src ? rel(ends.src.getBoundingClientRect()) : null);
        let it = this.items.get(link.key);
        if (!it) {
          const g = document.createElementNS(NS, 'g');
          const path = document.createElementNS(NS, 'path');
          const head = document.createElementNS(NS, 'path');
          path.setAttribute('class', 'svh-ptr-line'); head.setAttribute('class', 'svh-ptr-head');
          g.append(path, head);
          this.el.appendChild(g);
          it = { g, path, head, fresh: !reduce };
          this.items.set(link.key, it);
        }
        seen.add(link.key);
        it.g.setAttribute('class', 'svh-ptr k-' + link.kind + (this.hl && this.hl.has(link.key) ? ' is-hl' : '') + (this.hl && !this.hl.has(link.key) ? ' is-dim' : ''));
        it.g.dataset.key = link.key;
        it.path.setAttribute('d', geo.d);
        it.head.setAttribute('d', geo.head);
        if (it.fresh) {
          it.fresh = false;
          const len = it.path.getTotalLength ? it.path.getTotalLength() : 200;
          it.path.style.strokeDasharray = len + ' ' + len;
          it.path.style.strokeDashoffset = String(len);
          it.head.style.opacity = '0';
          void it.path.getBoundingClientRect();
          it.g.classList.add('is-drawing');
          requestAnimationFrame(() => { it.path.style.strokeDashoffset = '0'; it.head.style.opacity = ''; });
          setTimeout(() => { it.path.style.strokeDasharray = ''; it.path.style.strokeDashoffset = ''; it.g.classList.remove('is-drawing'); }, 720);
        }
      });
      this.items.forEach((it, key) => {
        if (seen.has(key)) return;
        this.items.delete(key);
        if (reduce) { it.g.remove(); return; }
        it.g.classList.add('is-leaving');
        setTimeout(() => it.g.remove(), 320);
      });
    }
  }

  return ArrowLayerDraw;
});

/* ---- js/ui/arrow-layer.js ---- */
/**
 * ArrowLayer: draws reference pointers as SVG curves over the arena.
 * Geometry is read from the DOM (port dot -> target card), so it works for any
 * layout (side by side on desktop, stacked on mobile) and while cards move.
 * New pointers draw themselves in; follow(ms) re-routes every frame while CSS
 * transitions run or a card is dragged. Colours come from CSS tokens
 * (var(--jb-accent) ...), and draw() is re-run on theme change.
 *
 *   arrows.set(links, (link) => ({ from: portEl, to: cardEl }));  arrows.follow(700);
 */
JB.module('pg.stackVsHeap.ArrowLayer', (JB) => {
  const { route } = JB.require('pg.stackVsHeap.parts.ArrowLayerRoute');
  const ArrowLayerDraw = JB.require('pg.stackVsHeap.parts.ArrowLayerDraw');

  class ArrowLayer extends ArrowLayerDraw {
    static defaults = { content: null };

    init() {
      this.content = this.opts.content || this.el.parentElement;
      this.links = [];
      this.resolve = () => null;
      this.items = new Map();
      this.hl = null;
      this.stopFollow = null;
      this.addCleanup(() => this.stopFollow && this.stopFollow());
    }

    set(links, resolve) { this.links = links; this.resolve = resolve; this.draw(); }

    /** Re-route every frame for `ms` (while cards / frames animate). */
    follow(ms) {
      const until = performance.now() + (JB.dom.prefersReducedMotion() ? 0 : ms || 700);
      if (this.stopFollow) { this.until = Math.max(this.until, until); return; }
      this.until = until;
      this.stopFollow = JB.core.ticker.add(() => {
        this.draw();
        if (performance.now() > this.until) { this.stopFollow(); this.stopFollow = null; }
      });
      this.draw();
    }

    /** Emphasise a set of link keys (others dim); null clears. */
    highlight(keys) { this.hl = keys && keys.size ? keys : null; this.draw(); }

    count() { return this.items.size; }
  }
  ArrowLayer.route = route;
  return ArrowLayer;
});

/* ---- js/ui/inspector/objects.js ---- */
/** Details of one object. */
JB.module('pg.stackVsHeap.parts.InspectorObjects', (JB) => {
  const Component = JB.require('core.Component');
  const { esc, replay } = JB.require('dom');

  const ICONS = { start: 'fa-flag-checkered', call: 'fa-layer-group', return: 'fa-reply', pop: 'fa-arrow-up-from-bracket', alloc: 'fa-plus', 'copy-value': 'fa-clone', 'copy-ref': 'fa-link', assign: 'fa-pen', drop: 'fa-link-slash', repoint: 'fa-arrow-right-arrow-left', mutate: 'fa-pen-to-square', unreachable: 'fa-ghost', collect: 'fa-recycle', compare: 'fa-scale-balanced', info: 'fa-circle-info', error: 'fa-triangle-exclamation', limit: 'fa-hand' };
  const bytes = (v) => Math.round(v) + ' B';

  /** `code` spans in narrator text -> <code>, everything else escaped. */
  const rich = (text) => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');

  /** Detail HTML for one heap object (shared by the popover and the inspector panel). */
  function objectDetail(n, referrers) {
    const rows = n.fields.map((f) => '<tr><th>' + esc(n.kind === 'array' || n.kind === 'set' ? '[' + f.key + ']' : f.key) + '</th><td class="' + (f.value.kind === 'ref' ? 't-ref' : 't-' + f.value.type) + '">' + esc(f.value.kind === 'ref' ? '→ #' + f.value.ref : f.value.display) + '</td></tr>').join('');
    return '<div class="svh-od-head"><b>#' + n.id + ' ' + esc(n.label) + '</b><span class="jb-badge ' + (n.state === 'garbage' ? 'new' : 'live') + '">' + (n.state === 'garbage' ? 'unreachable' : '<i></i>live') + '</span></div>' +
      '<dl class="svh-od-meta"><dt>Address</dt><dd class="jb-mono">' + esc(n.address) + '</dd><dt>Size</dt><dd class="jb-mono">≈ ' + n.size + ' B</dd><dt>Referenced by</dt><dd>' +
      (referrers.length ? referrers.map((r) => '<code>' + esc(r) + '</code>').join(' ') : '<span class="jb-muted">nothing (no path from a root)</span>') + '</dd></dl>' +
      (rows ? '<table class="svh-od-fields">' + rows + '</table>' : '<p class="jb-muted svh-od-none">' + (n.kind === 'function' || n.kind === 'class' ? 'Function object: code plus a pointer to its captured scope.' : 'No own enumerable fields.') + '</p>') +
      (n.more ? '<p class="jb-muted svh-od-none">+' + n.more + ' more not captured</p>' : '');
  }

  class InspectorObjects extends Component {
    showObject(n, referrers) {
      if (!n) { this.objPanel.hidden = true; return; }
      const was = this.objPanel.hidden;
      this.objPanel.hidden = false;
      this.objBody.innerHTML = objectDetail(n, referrers);
      if (was) replay(this.objPanel, 'jb-anim-rise');
    }

    /** Floating detail card beside a heap card (pointer devices). */
    popover(n, referrers, anchor) {
      const pop = this.pop;
      if (!n || !anchor) { pop.classList.remove('is-open'); pop.hidden = true; return; }
      pop.innerHTML = objectDetail(n, referrers);
      pop.hidden = false;
      const r = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
      let x = r.right + 12, y = r.top;
      if (x + pw > innerWidth - 8) x = r.left - pw - 12;
      if (x < 8) x = Math.max(8, Math.min(innerWidth - pw - 8, r.left));
      if (x === r.left || x < r.left && x + pw > r.left) y = r.bottom + 10;
      y = Math.max(8, Math.min(innerHeight - ph - 8, y));
      pop.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      requestAnimationFrame(() => pop.classList.add('is-open'));
    }
  }

  return { InspectorObjects, bytes, ICONS, rich, objectDetail };
});

/* ---- js/ui/inspector.js ---- */
/**
 * Inspector: the analysis column. Renders the narrator's explanation (staggered
 * entries, aria-live), tweened memory stats + heap meter, the preset lesson,
 * the selected heap object's details, and captured console output.
 * Also hosts the floating object popover used on hover.
 * Emits: 'clear-selection'.
 */
JB.module('pg.stackVsHeap.Inspector', (JB) => {
  const NumberTween = JB.require('pg.stackVsHeap.NumberTween');
  const { qs, esc, replay } = JB.require('dom');
  const { bytes, ICONS, rich, objectDetail } = JB.require('pg.stackVsHeap.parts.InspectorObjects');
  const InspectorObjects = JB.require('pg.stackVsHeap.parts.InspectorObjects').InspectorObjects;

  class Inspector extends InspectorObjects {
    init() {
      const el = this.el;
      this.headline = qs('#svh-headline', el);
      this.events = qs('#svh-events', el);
      this.kind = qs('#svh-kind', el);
      this.tw = {
        stack: new NumberTween(qs('#svh-stat-stack', el), { format: bytes }).mount(),
        heap: new NumberTween(qs('#svh-stat-heap', el), { format: bytes }).mount(),
        garbage: new NumberTween(qs('#svh-stat-garbage', el), { format: bytes }).mount(),
      };
      this.meter = qs('#svh-meter', el);
      this.objPanel = qs('#svh-object-panel', el);
      this.objBody = qs('#svh-object', el);
      this.consoleEl = qs('#svh-console', el);
      this.consoleCount = qs('#svh-console-count', el);
      this.lessonTitle = qs('#svh-lesson-title', el);
      this.lessonText = qs('#svh-lesson', el);
      this.listen(qs('#svh-object-close', el), 'click', () => this.emit('clear-selection'));
      this.pop = qs('#svh-pop');
    }

    narrate(n, kind) {
      this.headline.innerHTML = rich(n.headline);
      this.headline.className = 'svh-headline tone-' + (n.tone || 'info');
      replay(this.headline, 'svh-head-in');
      this.events.innerHTML = n.events.map((e, i) => '<li class="ev-' + e.type + '" style="--d:' + (i * 60) + 'ms"><i class="fa-solid ' + (ICONS[e.type] || ICONS.info) + '" aria-hidden="true"></i><span>' + rich(e.text) + '</span></li>').join('');
      if (kind) { this.kind.textContent = kind; this.kind.className = 'end jb-badge ' + (kind === 'error' ? 'danger' : kind === 'gc' ? 'live' : 'accent'); }
    }

    message(headline, text, tone) { this.narrate({ headline, tone, events: text ? [{ type: tone === 'error' ? 'error' : 'info', text }] : [] }, tone === 'error' ? 'error' : 'ready'); }

    stats(v, peak) {
      const s = v ? v.stats : { stackBytes: 0, heapBytes: 0, garbageBytes: 0, frames: 0, slots: 0, liveCount: 0, garbageCount: 0 };
      this.tw.stack.set(s.stackBytes); this.tw.heap.set(s.heapBytes); this.tw.garbage.set(s.garbageBytes);
      qs('#svh-stat-frames', this.el).textContent = s.frames + (s.frames === 1 ? ' frame · ' : ' frames · ') + s.slots + (s.slots === 1 ? ' slot' : ' slots');
      qs('#svh-stat-objects', this.el).textContent = s.liveCount + (s.liveCount === 1 ? ' object' : ' objects');
      qs('#svh-stat-gcount', this.el).textContent = s.garbageCount + (s.garbageCount === 1 ? ' block' : ' blocks') + ' pending';
      const total = s.heapBytes + s.garbageBytes;
      const pct = peak ? Math.round((total / peak) * 100) : 0;
      this.meter.style.setProperty('--v', pct + '%');
      this.meter.style.setProperty('--meter', s.garbageBytes ? 'var(--jb-warning)' : 'var(--jb-accent)');
      this.meter.setAttribute('aria-valuenow', String(pct));
      qs('#svh-meter-label', this.el).textContent = pct + '% of peak heap';
    }

    lesson(title, text) { this.lessonTitle.textContent = title; this.lessonText.innerHTML = rich(text); }

    console(lines, upto) {
      const shown = lines.filter((l) => l.step <= upto);
      this.consoleCount.textContent = shown.length ? String(shown.length) : '';
      if (!shown.length) { this.consoleEl.innerHTML = '<p class="svh-console-empty">Output of <code>console.log</code> appears here as you step.</p>'; return; }
      const cls = { log: 'info', info: 'info', warn: 'warn', error: 'err' };
      this.consoleEl.innerHTML = shown.map((l, i) => '<div><time>' + String(i + 1).padStart(2, '0') + '</time><span class="' + (cls[l.level] || 'info') + '">' + esc(l.text) + '</span></div>').join('');
    }
  }
  Inspector.objectDetail = objectDetail;
  Inspector.rich = rich;
  return Inspector;
});

/* ---- js/ui/transport.js ---- */
/**
 * Transport: step controls under the editor (first / prev / play / next / last,
 * a scrubber and a speed slider). Owns autoplay timing on the shared ticker,
 * but never the cursor itself: it only emits intents.
 * Emits: 'first' 'prev' 'next' 'last' 'seek' (index) 'tick' (autoplay advance)
 *        'play' / 'pause' 'speed' (steps per second).
 */
JB.module('pg.stackVsHeap.Transport', (JB) => {
  const Component = JB.require('core.Component');
  const { qs, replay } = JB.require('dom');

  class Transport extends Component {
    static defaults = { speed: 1.5 };

    init() {
      const el = this.el;
      this.b = { first: qs('#svh-first', el), prev: qs('#svh-prev', el), play: qs('#svh-play', el), next: qs('#svh-next', el), last: qs('#svh-last', el) };
      this.scrub = qs('#svh-scrub', el);
      this.speedIn = qs('#svh-speed', el);
      this.speedOut = qs('#svh-speed-out', el);
      this.counter = qs('#svh-step');
      this.playing = false;
      this.acc = 0;
      ['first', 'prev', 'next', 'last'].forEach((k) => this.listen(this.b[k], 'click', () => { this.pause(); this.emit(k); }));
      this.listen(this.b.play, 'click', () => this.toggle());
      this.listen(this.scrub, 'input', () => { this.pause(); this.emit('seek', +this.scrub.value); });
      this.listen(this.speedIn, 'input', () => this.setSpeed(+this.speedIn.value, true));
      this.setSpeed(this.opts.speed);
      this.every((dt) => {
        if (!this.playing) return;
        this.acc += dt * this.speed;
        if (this.acc >= 1) { this.acc = 0; this.emit('tick'); }
      });
    }

    setSpeed(v, user) {
      this.speed = Math.max(+this.speedIn.min || 0.5, Math.min(+this.speedIn.max || 4, v));
      this.speedIn.value = String(this.speed);
      this.fill(this.speedIn);
      this.speedOut.textContent = this.speed + '×';
      if (user) this.emit('speed', this.speed);
    }

    fill(range) {
      const min = +range.min, max = +range.max, v = +range.value;
      range.style.setProperty('--fill', (max > min ? ((v - min) / (max - min)) * 100 : 0) + '%');
    }

    toggle() { if (this.playing) this.pause(); else this.play(); }

    play() {
      if (this.playing || this.b.play.disabled) return;
      this.playing = true; this.acc = 1;  // first advance happens immediately
      this.paint();
      this.emit('play');
    }

    pause() {
      if (!this.playing) return;
      this.playing = false;
      this.paint();
      this.emit('pause');
    }

    paint() {
      const b = this.b.play;
      b.innerHTML = '<i class="fa-solid ' + (this.playing ? 'fa-pause' : 'fa-play') + '" aria-hidden="true"></i>';
      b.setAttribute('aria-label', this.playing ? 'Pause autoplay' : 'Autoplay steps');
      b.setAttribute('aria-pressed', String(this.playing));
      b.dataset.tip = this.playing ? 'Pause (Space)' : 'Autoplay (Space)';
      b.classList.toggle('is-playing', this.playing);
    }

    update(index, size) {
      const has = size > 0;
      this.b.first.disabled = this.b.prev.disabled = !has || index <= 0;
      this.b.next.disabled = this.b.last.disabled = !has || index >= size - 1;
      this.b.play.disabled = !has || size < 2;
      if (has && index >= size - 1) this.pause();
      this.scrub.max = String(Math.max(0, size - 1));
      this.scrub.value = String(index);
      this.scrub.disabled = size < 2;
      this.scrub.setAttribute('aria-valuetext', 'Step ' + (has ? index + 1 : 0) + ' of ' + size);
      this.fill(this.scrub);
      const text = 'Step ' + (has ? index + 1 : 0) + ' / ' + size;
      if (this.counter.textContent !== text) { this.counter.textContent = text; replay(this.counter, 'svh-tick'); }
    }
  }
  return Transport;
});

/* ---- js/main/render.js ---- */
/** Drawing one step. */
JB.module('pg.stackVsHeap.main.render', (JB) => (app) => {
  const { replay } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { config, narrator, layout } = P;
  Object.assign(app, { render, renderEmpty });

  function resolve(link) {
    const to = app.heap.card(link.to);
    if (link.from.type === 'field') return { from: app.heap.fieldPort(link.from.id, link.from.key), to, src: app.heap.card(link.from.id) };
    return { from: app.stack.port(link.from), to };
  }

  function placeHeap(v) {
    const w = app.heap.el.clientWidth || 300;
    const small = w < 400;
    const pad = config.layout.pad, gap = small ? 22 : config.layout.gapX;
    // Narrow screens: size cards so two columns fit; wide screens use the configured width.
    const cw = small ? Math.max(130, Math.min(config.layout.cardWidth, Math.floor((w - 2 * pad - gap) / 2))) : config.layout.cardWidth;
    app.heap.el.style.setProperty('--svh-card-w', cw + 'px');
    const heights = app.heap.sync(v ? v.nodes : []);
    app.heap.place(layout.layout(v ? v.nodes : [], { width: w, heights, cardWidth: cw, gapX: gap, mode: small ? 'masonry' : 'depth' }));
  }

  function render(e) {
    const v = app.timeline.view(e.index);
    app.state.view = v;
    if (!v) return;
    const nodesById = new Map(v.nodes.map((n) => [n.id, n]));
    app.stack.render(v, nodesById);
    placeHeap(v);
    app.arrows.set(v.links, resolve);
    app.arrows.follow(e.reason === 'load' ? 900 : 700);

    if (e.reason !== 'resize' && e.reason !== 'tidy') {
      const n = e.reason === 'sweep' ? narrator.sweep(app.state.swept) : narrator.describe(e.index > 0 ? app.timeline.view(e.index - 1) : null, v);
      app.inspector.narrate(n, e.reason === 'sweep' ? 'gc' : app.KIND[v.step.kind]);
    }
    if (!app.state.peak) app.state.peak = app.timeline.peakHeap();
    app.inspector.stats(v, app.state.peak);
    app.inspector.console(app.state.trace ? app.state.trace.console : [], v.step.index);
    if (v.step.line) app.editor.setActive(v.step.line, v.step.kind === 'call' ? v.step.line : v.step.endLine, v.step.kind === 'error' ? 'error' : 'run');
    else app.editor.clearActive();
    app.transport.update(e.index, v.size);

    const g = v.stats.garbageCount;
    app.gcBadge.className = 'jb-badge ' + (g ? 'new svh-pending' : 'live');
    app.gcBadge.innerHTML = g ? '<i class="fa-solid fa-ghost" aria-hidden="true"></i> GC: ' + g + (g === 1 ? ' block' : ' blocks') + ' pending' : '<i></i>GC: stable';
    if (e.reason !== 'resize') replay(app.gcBadge, 'jb-anim-pop');
    app.gcBtn.disabled = !g;

    if (app.state.selected != null && !nodesById.has(app.state.selected)) app.clearSelection();
    else if (app.state.selected != null) app.showSelection();
    app.applyHighlight();
  }

  function renderEmpty() {
    app.state.view = null;
    app.stack.clear(); app.heap.clear(); app.arrows.set([], resolve);
    app.transport.update(0, 0);
    app.inspector.stats(null, 0);
    app.inspector.console([], 0);
    app.gcBtn.disabled = true;
    app.gcBadge.className = 'jb-badge live'; app.gcBadge.innerHTML = '<i></i>GC: stable';
  }
  // Re-route pointers once card moves / alloc animations settle (they can outlast follow()).
  app.settle = (e) => { if (e.target.classList && e.target.classList.contains('svh-obj')) app.arrows.draw(); };
});

/* ---- js/main/selection.js ---- */
/** Following and selecting objects. */
JB.module('pg.stackVsHeap.main.selection', (JB) => (app) => {
  const { qs, canHover } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { Timeline } = P;
  Object.assign(app, { applyHighlight, showSelection, selectObject, clearSelection });

  /* ---------- selection & hover ---------- */
  const linkKeys = (pred) => new Set(app.state.view ? app.state.view.links.filter(pred).map((l) => l.key) : []);

  function applyHighlight() {
    const id = app.state.hover != null ? app.state.hover : app.state.selected;
    if (id == null || !app.state.view) { app.arrows.highlight(null); app.heap.highlight(null); app.stack.highlight(null); return; }
    const keys = linkKeys((l) => l.to === id || (l.from.type === 'field' && l.from.id === id));
    const ids = new Set([id]);
    app.state.view.links.forEach((l) => { if (keys.has(l.key)) { ids.add(l.to); if (l.from.type === 'field') ids.add(l.from.id); } });
    app.arrows.highlight(keys); app.heap.highlight(ids); app.stack.highlight(id);
  }

  function showSelection() {
    const n = app.state.view && app.state.view.nodes.find((x) => x.id === app.state.selected);
    app.inspector.showObject(n, n ? Timeline.referrers(app.state.view, n.id) : []);
  }

  function selectObject(id) {
    if (app.state.selected === id) { clearSelection(); return; }
    app.state.selected = id;
    app.heap.select(id);
    showSelection();
    applyHighlight();
    if (!canHover()) { const p = qs('#svh-object-panel'); p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  function clearSelection() {
    app.state.selected = null;
    app.heap.select(null);
    app.inspector.showObject(null);
    applyHighlight();
  }
});

/* ---- js/main/actions.js ---- */
/** What the visitor can do. */
JB.module('pg.stackVsHeap.main.actions', (JB) => (app) => {
  const { qs, replay } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { config, presets } = P;
  Object.assign(app, { setStale, visualize, loadPreset, runGC, setAutoGC, tidy });

  /* ---------- actions ---------- */
  function setStale(on) {
    app.state.stale = on;
    app.runBtn.classList.toggle('svh-attn', on);
    const edited = !!app.state.preset && app.editor.value !== app.state.preset.code;
    app.dirtyBadge.hidden = !edited;
    app.resetBtn.hidden = !edited;
  }

  function visualize(opts) {
    const o = opts || {};
    app.transport.pause();
    app.clearSelection();
    app.inspector.popover(null);
    app.heap.tidy();
    app.stack.clear(); app.heap.clear();
    const trace = app.tracer.run(app.editor.value);
    app.state.trace = trace; app.state.peak = 0; app.state.swept = [];
    setStale(false);
    if (trace.error && trace.error.phase === 'compile') {
      app.timeline.load({ steps: [] });
      app.renderEmpty();
      app.inspector.message(trace.error.name + ': ' + trace.error.message, 'Fix the code and press Visualize again.' + (trace.error.line ? ' The problem is around line ' + trace.error.line + '.' : ''), 'error');
      if (trace.error.line) app.editor.setActive(trace.error.line, trace.error.line, 'error'); else app.editor.clearActive();
      replay(qs('.svh-source'), 'jb-anim-shake');
      JB.toast(trace.error.name + (trace.error.line ? ' on line ' + trace.error.line : ''), { type: 'error' });
      return trace;
    }
    app.timeline.load(trace);
    if (trace.error) JB.toast(trace.error.name + ' on line ' + trace.error.line + ': see the last step', { type: 'error' });
    else if (trace.truncated) JB.toast('Stopped after ' + config.limits.maxSteps + ' steps (runaway loop?)', { type: 'info', icon: 'fa-hand' });
    else if (!o.quiet) JB.toast('Traced ' + trace.steps.length + ' steps', { type: 'success' });
    if (!o.quiet) JB.smallScreen.show(qs('#svh-transport'));
    if (o.play) app.transport.play();
    return trace;
  }

  function loadPreset(id, opts) {
    const p = presets.byId(id) || presets.byId(presets.defaultId);
    app.state.preset = p;
    app.select.value = p.id;
    app.editor.value = p.code;
    app.store.set('preset', p.id);
    app.store.remove('code');
    app.inspector.lesson(p.title, p.lesson);
    try { history.replaceState(null, '', location.pathname + '?preset=' + encodeURIComponent(p.id) + location.hash); } catch (e) { /* file:// */ }
    visualize({ quiet: true });
    if (opts && opts.announce) JB.toast('Loaded “' + p.title + '”', { type: 'info', icon: 'fa-book-open' });
    return p;
  }

  function runGC() {
    const swept = app.timeline.sweep();
    if (!swept.length) { JB.toast('Nothing to collect: every block is reachable', { type: 'info', icon: 'fa-recycle' }); return; }
    JB.toast('Reclaimed ' + swept.length + (swept.length === 1 ? ' block' : ' blocks') + ' (≈ ' + swept.reduce((s, n) => s + n.size, 0) + ' B)', { type: 'success', icon: 'fa-recycle' });
  }

  function setAutoGC(on) {
    app.autoGC.checked = on;
    app.store.set('autoGC', on);
    app.timeline.setAutoGC(on);
    JB.toast('Auto GC ' + (on ? 'on: unreachable blocks are reclaimed on the next step' : 'off: garbage piles up until you run GC'), { type: 'info', icon: 'fa-recycle' });
  }

  function tidy() {
    const n = app.heap.tidy();
    if (app.state.view) app.render({ index: app.timeline.index, reason: 'tidy' });
    JB.toast(n ? 'Layout tidied' : 'Layout is already tidy', { type: 'info', icon: 'fa-wand-magic-sparkles' });
  }
});

/* ---- js/main/views.js ---- */
/** The tracer and its views. */
JB.module('pg.stackVsHeap.main.views', (JB) => (app) => {
  const { qs, h } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { config, presets, Timeline } = P;

  const store = app.store = new JB.core.Store('jb.stack-vs-heap');

  /* ---------- core ---------- */
  app.tracer = new P.MemoryTracer();
  const timeline = app.timeline = new Timeline({ autoGC: store.get('autoGC', true) !== false });

  /* ---------- ui ---------- */
  app.editor = new P.CodeEditor(qs('#svh-editor')).mount();
  app.stack = new P.StackView(qs('#svh-stack')).mount();
  app.heap = new P.HeapView(qs('#svh-heap'), { cardFields: config.limits.cardFields }).mount();
  const content = qs('#svh-content');
  app.arrows = new P.ArrowLayer(qs('#svh-arrows'), { content }).mount();
  app.inspector = new P.Inspector(qs('#svh-side')).mount();
  app.transport = new P.Transport(qs('#svh-transport'), { speed: store.get('speed', config.playback.defaultSpeed) }).mount();

  const select = app.select = qs('#svh-preset');
  app.runBtn = qs('#svh-run');
  app.gcBtn = qs('#svh-gc-run');
  app.gcBadge = qs('#svh-gc');
  const autoGC = app.autoGC = qs('#svh-autogc');
  app.dirtyBadge = qs('#svh-dirty');
  app.resetBtn = qs('#svh-reset');

  app.state = { preset: null, trace: null, view: null, peak: 0, selected: null, hover: null, stale: false, swept: [], pinnedToast: false };

  /* ---------- static content ---------- */
  presets.list.forEach((p, i) => select.appendChild(h('option', { value: p.id }, (i + 1) + '. ' + p.title)));
  qs('#svh-note').textContent = config.copy.modelNote + ' ' + config.copy.limitsNote;
  const legend = qs('#svh-legend');
  config.legend.forEach((l) => legend.appendChild(h('span', { class: 'svh-key k-' + l.cls, 'data-tip': l.tip, 'data-tip-pos': 'up', tabindex: '0' }, h('i', { 'aria-hidden': 'true' }), l.label)));
  legend.appendChild(h('span', { class: 'svh-key k-ptr', 'data-tip': 'A reference: the address stored in a slot or field', 'data-tip-pos': 'up', tabindex: '0' }, h('i', { 'aria-hidden': 'true' }), 'Pointer'));
  autoGC.checked = timeline.autoGC;

  /* ---------- rendering ---------- */
  app.KIND = { start: 'start', call: 'call', stmt: 'statement', return: 'return', error: 'error' };
});

/* ---- js/main/events.js ---- */
/** What the timeline and the memory views report. */
JB.module('pg.stackVsHeap.main.events', (JB) => (app) => {
  const { qs, canHover } = JB.dom;
  const P = JB.pg.stackVsHeap;
  const { Timeline } = P;

  app.timeline.on('change', app.render);
  app.heap.el.addEventListener('transitionend', app.settle);
  app.heap.el.addEventListener('animationend', app.settle);
  app.stack.el.addEventListener('animationend', () => app.arrows.draw());
  app.timeline.on('sweep', (e) => { app.state.swept = e.objects; });

  app.stack.on('hover', (h) => { app.state.hover = h ? h.ref : null; app.applyHighlight(); });
  app.heap.on('hover', (id) => {
    app.state.hover = id;
    app.applyHighlight();
    if (!canHover()) return;
    const n = id != null && app.state.view && app.state.view.nodes.find((x) => x.id === id);
    app.inspector.popover(n || null, n ? Timeline.referrers(app.state.view, id) : [], n ? app.heap.card(id) : null);
  });
  app.heap.on('select', (id) => { app.inspector.popover(null); app.selectObject(id); });
  app.heap.on('move', () => { app.inspector.popover(null); app.arrows.draw(); });
  app.heap.on('dragend', (id) => {
    app.arrows.follow(200);
    if (!app.state.pinnedToast) { app.state.pinnedToast = true; JB.toast('Pinned #' + id + '. Press L to tidy the layout', { type: 'info', icon: 'fa-thumbtack' }); }
  });
  app.inspector.on('clear-selection', app.clearSelection);
  qs('#svh-scroll').addEventListener('scroll', () => app.inspector.popover(null), { passive: true });
});

/* ---- js/main/controls.js ---- */
/** Buttons, editor and transport. */
JB.module('pg.stackVsHeap.main.controls', (JB) => (app) => {
  const { qs } = JB.dom;

  /* ---------- inputs ---------- */
  app.runBtn.addEventListener('click', () => app.visualize());
  app.select.addEventListener('change', () => app.loadPreset(app.select.value, { announce: true }));
  app.resetBtn.addEventListener('click', () => app.loadPreset(app.state.preset.id));
  app.gcBtn.addEventListener('click', app.runGC);
  app.autoGC.addEventListener('change', () => app.setAutoGC(app.autoGC.checked));
  qs('#svh-tidy').addEventListener('click', app.tidy);
  let saveT = 0;
  app.editor.on('input', (code) => {
    app.setStale(true);
    app.editor.clearError();
    clearTimeout(saveT);
    saveT = setTimeout(() => app.store.set('code', code), 250);
  });
  app.transport.on('first', () => app.timeline.first());
  app.transport.on('prev', () => app.timeline.prev());
  app.transport.on('next', () => app.timeline.next());
  app.transport.on('last', () => app.timeline.last());
  app.transport.on('seek', (i) => app.timeline.go(i, 'seek'));
  app.transport.on('tick', () => { if (!app.timeline.next()) app.transport.pause(); });
  app.transport.on('speed', (s) => app.store.set('speed', s));
  app.transport.on('play', () => { if (app.timeline.atEnd) app.timeline.first(); });

  JB.theme.onChange(() => app.arrows.follow(450));   // colours are CSS tokens; re-route after the theme transition
  let rz = 0;
  const ro = new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (app.state.view) app.render({ index: app.timeline.index, reason: 'resize' }); }); });
  ro.observe(qs('#svh-heap').parentElement);
  app.has = () => app.timeline.size > 0;
});

/* ---- js/main/shortcuts.js ---- */
/** Keyboard shortcuts. */
JB.module('pg.stackVsHeap.main.shortcuts', (JB) => (app) => {
  const P = JB.pg.stackVsHeap;
  const { presets } = P;
  const sc = JB.shortcuts;

  sc.register({ key: 'mod+enter', label: 'Visualize memory', run: () => app.visualize(), allowInInputs: true });
  sc.register({ key: ['arrowright', 'n'], label: 'Next step', run: () => { app.transport.pause(); app.timeline.next(); }, when: app.has });
  sc.register({ key: ['arrowleft', 'p'], label: 'Previous step', run: () => { app.transport.pause(); app.timeline.prev(); }, when: app.has });
  sc.register({ key: 'home', label: 'First step', run: () => { app.transport.pause(); app.timeline.first(); }, when: app.has });
  sc.register({ key: 'end', label: 'Last step', run: () => { app.transport.pause(); app.timeline.last(); }, when: app.has });
  sc.register({ key: 'space', label: 'Play / pause autoplay', run: () => app.transport.toggle(), when: app.has });
  sc.register({ key: 'g', label: 'Run garbage collector', run: app.runGC, when: app.has });
  sc.register({ key: 'a', label: 'Toggle auto GC', run: () => app.setAutoGC(!app.timeline.autoGC) });
  sc.register({ key: 'l', label: 'Tidy heap layout', run: app.tidy });
  sc.register({ key: 'e', label: 'Focus the code editor', run: () => app.editor.focus() });
  sc.register({ key: 'r', label: 'Restore the example code', run: () => app.loadPreset(app.state.preset.id, { announce: true }) });
  sc.register({ key: 'escape', label: 'Clear object selection', run: app.clearSelection, when: () => app.state.selected != null });
  presets.list.slice(0, 9).forEach((p, i) => sc.register({ key: String(i + 1), label: i === 0 ? 'Load example 1–9' : '', hidden: i > 0, run: () => app.loadPreset(p.id, { announce: true }) }));

  /* ---------- boot ---------- */
  const urlPreset = app.urlPreset = new URLSearchParams(location.search).get('preset');
  app.startId = presets.byId(urlPreset) ? urlPreset : (presets.byId(app.store.get('preset')) ? app.store.get('preset') : presets.defaultId);
});

/* ---- js/main/start.js ---- */
/** Saved choices and the first trace. */
JB.module('pg.stackVsHeap.main.start', (JB) => (app) => {
  const P = JB.pg.stackVsHeap;

  const saved = app.store.get('code', null);   // read before loadPreset() clears it
  app.loadPreset(app.startId);
  if (!app.urlPreset && typeof saved === 'string' && saved !== app.state.preset.code) {
    app.editor.value = saved;
    app.store.set('code', saved);
    app.visualize({ quiet: true });
  }
  app.setStale(false);

  P.app = { tracer: app.tracer, timeline: app.timeline, editor: app.editor, stack: app.stack, heap: app.heap, arrows: app.arrows, inspector: app.inspector, transport: app.transport, store: app.store, visualize: app.visualize, loadPreset: app.loadPreset, runGC: app.runGC, setAutoGC: app.setAutoGC, tidy: app.tidy, state: app.state };
});

/* ---- js/main.js ---- */
/**
 * Stack vs Heap Arena: composition root.
 * Wires the pure core (MemoryTracer -> Timeline -> narrator / layout) to the UI
 * components (CodeEditor, StackView, HeapView, ArrowLayer, Inspector, Transport),
 * registers keyboard shortcuts and persists preferences. No rendering logic of
 * its own beyond orchestration.
 */
JB.dom.ready(() => {
  const app = {}; // what the parts share: views, state and actions
  const { main } = JB.pg.stackVsHeap;
  [main.render, main.selection, main.actions, main.views, main.events, main.controls, main.shortcuts, main.start].forEach((install) => install(app));
});
