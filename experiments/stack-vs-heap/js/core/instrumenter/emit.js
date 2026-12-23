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
