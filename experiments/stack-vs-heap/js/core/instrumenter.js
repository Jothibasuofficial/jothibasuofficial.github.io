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
(function (JB) {
  'use strict';
  var api = JB.module('pg.stackVsHeap.instrumenter', function (JB) {
    const { tokenize, isSignificant } = JB.require('pg.stackVsHeap.lexer');

    const CONTROL = new Set(['if', 'for', 'while', 'do', 'try']);
    const DECL = new Set(['let', 'const', 'var']);
    const OPEN = { '(': 1, '[': 1, '{': 1 }, CLOSE = { ')': 1, ']': 1, '}': 1 };
    // A line ending in one of these continues on the next line.
    const CONT_END = new Set(['=', '+', '-', '*', '/', '%', '**', ',', '&&', '||', '??', '?', ':', '=>', '.', '?.', '==', '===', '!=', '!==', '<', '>', '<=', '>=',
      '&', '|', '^', '<<', '>>', '>>>', '+=', '-=', '*=', '/=', '%=', '**=', '&&=', '||=', '??=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '!', '~', '...', 'in', 'of', 'instanceof', 'new', 'typeof', 'delete', 'void', 'await']);
    // A line starting with one of these continues the previous line.
    const CONT_START = new Set(['.', '?.', '?', ':', '&&', '||', '??', '=>', ',', '=', '==', '===', '!=', '!==', '*', '/', '%', '**', '<', '>', '<=', '>=', '&', '|', '^', 'instanceof', 'in', 'of']);

    const IDENT_RE = /^[A-Za-z_$À-￿][\w$À-￿]*$/;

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

    const snippetOf = (text) => text.replace(/\/\/[^\n]*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, 140);

    function instrument(source, opts) {
      const mode = (opts && opts.mode) || 'deep';
      const deep = mode === 'deep';
      const src = String(source == null ? '' : source).replace(/\r\n?/g, '\n');
      const { lines, info } = analyse(src);
      const chunks = [{ id: 0, kind: 'program', line: 0, endLine: 0, snippet: '(program start)', name: 'global', label: 'global', params: [], hoisted: [], declares: [] }];
      const addChunk = (c) => { c.id = chunks.length; chunks.push(c); return c.id; };
      const textOf = (a, b) => lines.slice(a - 1, b).join('\n');
      const sigOf = (a, b) => info.slice(a - 1, b).flatMap((L) => L.sig);

      /** Split lines [from, to] into raw lines and statement chunks. */
      function split(from, to) {
        const items = [];
        let ln = from;
        const nextSig = (k) => { for (let j = k; j <= to; j++) if (info[j - 1].sig.length) return info[j - 1]; return null; };
        while (ln <= to) {
          const L = info[ln - 1];
          if (!L.sig.length) { const e = Math.min(Math.max(L.reach, ln), to); items.push({ type: 'raw', from: ln, to: e }); ln = e + 1; continue; }
          const first = L.sig[0].value;
          if (L.min < 0 || first === 'else' || first === 'catch' || first === 'finally') { items.push({ type: 'raw', from: ln, to: ln }); ln++; continue; }
          let depth = 0, reach = ln, cur = ln, closed = false;
          const head = first;
          for (; cur <= to; cur++) {
            const C = info[cur - 1];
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

      /** Classify a chunk from its significant tokens. */
      function classify(it) {
        const sig = sigOf(it.from, it.to);
        const firstLine = info[it.from - 1].sig, lastLine = info[it.to - 1].sig;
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
          if (name && deep && multi && opensBlock && bareClose) return Object.assign(base, { kind: 'fnDecl', name, params });
          return Object.assign(base, { kind: 'fnOpaque', name });
        }
        if (v0 === 'class') return Object.assign(base, { kind: 'stmt', declares: sig[1] && sig[1].type === 'ident' ? [sig[1].value] : [], declKind: 'class' });
        if (DECL.has(v0)) {
          const declares = declaredNames(sig);
          const name = sig[1] && sig[1].type === 'ident' ? sig[1].value : null;
          // const f = function (a) {   |   const f = (a, b) => {   |   const f = a => {
          if (name && sig[2] && sig[2].value === '=' && deep && multi && opensBlock && bareClose) {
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
        if (deep && CONTROL.has(v0) && multi && opensBlock && closesBlock) return Object.assign(base, { kind: 'control' });
        if (v0 === 'return') return Object.assign(base, { kind: 'return' });
        return Object.assign(base, { kind: 'stmt', declares: [] });
      }

      /** Emit instrumented code for lines [from, to] inside scope `ctx`. */
      function emit(from, to, ctx) {
        let out = '';
        split(from, to).forEach((it) => {
          if (it.type !== 'chunk') { out += textOf(it.from, it.to) + '\n'; return; }
          const c = classify(it);
          const text = textOf(it.from, it.to);
          if (c.kind === 'fnOpaque') {
            if (c.name && !ctx.inBlock) ctx.hoisted.add(c.name);   // declarations are hoisted to the top of their scope
            out += text + '\n';
            return;
          }
          if (c.kind === 'fnDecl' || c.kind === 'fnVar') {
            const fctx = { inBlock: false, fn: true, names: new Set(c.params), hoisted: new Set() };
            const body = emit(it.from + 1, it.to - 1, fctx);
            const id = addChunk({ kind: 'call', line: c.line, endLine: c.line, snippet: snippetOf(info[c.line - 1].text), name: c.name, label: c.name + '(' + c.params.join(', ') + ')', params: c.params, hoisted: [...fctx.hoisted], declares: [] });
            fctx.hoisted.forEach((n) => fctx.names.add(n));
            // enter() lives inside the try block so its snapshot closure can see the body's let/const bindings.
            const enter = 'try{__rt.enter(' + id + ', ' + snapshotFn(fctx.names) + ');\n';
            if (c.kind === 'fnDecl') {
              if (!ctx.inBlock) ctx.hoisted.add(c.name);
              out += textOf(it.from, it.from) + '\n' + enter + body + '}finally{__rt.leave()}\n' + textOf(it.to, it.to) + '\n';
            } else {
              const did = addChunk({ kind: 'stmt', line: c.line, endLine: c.endLine, snippet: snippetOf(info[c.line - 1].text) + ' … }', declares: c.declares });
              declare(ctx, c.declares, c.declKind);
              out += '__rt.at(' + did + ');' + textOf(it.from, it.from) + '\n' + enter + body + '}finally{__rt.leave()}\n' + textOf(it.to, it.to) + '\n;__rt.t(' + did + ');\n';
            }
            return;
          }
          if (c.kind === 'control') {
            const id = addChunk({ kind: 'control', line: c.line, endLine: c.line, snippet: snippetOf(info[c.line - 1].text), declares: [] });
            const inner = emit(it.from + 1, it.to - 1, Object.assign({}, ctx, { inBlock: true, parent: ctx }));
            out += '__rt.at(' + id + ');' + textOf(it.from, it.from) + '\n' + inner + textOf(it.to, it.to) + '\n';
            return;
          }
          if (c.kind === 'return' && ctx.fn) {
            const id = addChunk({ kind: 'return', line: c.line, endLine: c.endLine, snippet: snippetOf(text), declares: [] });
            const sig = c.sig;
            const lastSig = sig[sig.length - 1].value === ';' ? sig.length - 2 : sig.length - 1;
            let expr = 'undefined';
            if (lastSig >= 1) {
              const a = sig[1].start, b = sig[lastSig].end;
              expr = src.slice(a, b);
            }
            // Keep any leading text on the first line (indentation) and trailing comments intact.
            const lineStart = lineOffset(c.line), lineEnd = lineOffset(c.endLine) + lines[c.endLine - 1].length;
            const before = src.slice(lineStart, sig[0].start), after = src.slice(sig[sig.length - 1].end, lineEnd);
            out += before + '__rt.at(' + id + ');return __rt.ret(' + id + ', (' + expr + '\n));' + after + '\n';
            return;
          }
          const declares = c.declares || [];
          const id = addChunk({ kind: 'stmt', line: c.line, endLine: c.endLine, snippet: snippetOf(text), declares: [] });
          chunks[id].declares = declare(ctx, declares, c.declKind);
          out += '__rt.at(' + id + ');' + text + '\n;__rt.t(' + id + ');\n';
        });
        return out;
      }

      /** Record declarations on the right scope; returns names visible to the frame snapshot. */
      function declare(ctx, names, kind) {
        if (!names || !names.length) return [];
        if (ctx.inBlock && kind !== 'var') return [];         // block-scoped: not visible from the frame snapshot
        let scope = ctx;
        while (scope.inBlock && scope.parent) scope = scope.parent; // `var` hoists to the function scope
        names.forEach((n) => scope.names.add(n));
        return names;
      }

      const offsets = [0];
      for (let i = 0; i < lines.length; i++) offsets.push(offsets[i] + lines[i].length + 1);
      const lineOffset = (n) => offsets[n - 1];

      const root = { inBlock: false, fn: false, names: new Set(), hoisted: new Set() };
      const body = emit(1, lines.length, root);
      root.hoisted.forEach((n) => root.names.add(n));
      chunks[0].hoisted = [...root.hoisted];
      const code = "'use strict';\n__rt.enter(0, " + snapshotFn(root.names) + ');\n' + body;
      return { code, chunks, mode, globals: [...root.names] };
    }

    /** A closure that reads every name in its own scope, skipping TDZ / missing bindings. */
    function snapshotFn(names) {
      const reads = [...names].filter((n) => IDENT_RE.test(n) && n !== '__rt' && n !== 'console').map((n) => 'try{__s[' + JSON.stringify(n) + ']=' + n + '}catch(__e){}').join('');
      return 'function(){var __s={};' + reads + 'return __s}';
    }

    return { instrument, analyse, patternNames, declaredNames, snapshotFn };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
