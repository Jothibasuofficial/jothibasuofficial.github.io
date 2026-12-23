/** What the memory panel shows: scopes and heap objects. */
JB.module('pg.jsVisualize.parts.InterpreterMemory', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { VPromise, isObject, isPlain, kindOf, inspect, fnLabel } = V;
  const InterpreterSteps = JB.require('pg.jsVisualize.parts.InterpreterSteps');

  class InterpreterMemory extends InterpreterSteps {
    captureMemory() {
      const envFrame = this.stack.slice().reverse().find((f) => f.env);
      let env = envFrame ? envFrame.env : this.global;
      const scopes = [];
      const roots = [];
      let pending = [];
      let sawFunction = false;
      const varsOf = (e) => {
        const out = [];
        e.vars.forEach((b, name) => {
          const item = Object.assign({ name, kind: b.kind, tdz: !b.init }, b.init ? this.view(b.value) : { type: 'tdz', text: '<uninitialized>', ref: null });
          out.push(item);
          if (b.init && isObject(b.value)) roots.push(b.value);
        });
        return out;
      };
      const flushBlocks = () => {
        pending.forEach((e) => { const vars = varsOf(e); if (vars.length) scopes.push({ id: 'env' + e.id, kind: 'block', name: '', vars }); });
        pending = [];
      };
      for (let e = env; e && e.kind !== 'builtin'; e = e.parent) {
        if (e.kind === 'block') { pending.push(e); continue; }
        if (e.kind === 'function' && !sawFunction) {
          sawFunction = true;
          const vars = pending.reduce((acc, b) => acc.concat(varsOf(b)), []).concat(varsOf(e));
          pending = [];
          if (vars.length) scopes.push({ id: 'env' + e.id, kind: 'local', name: e.label, vars });
          continue;
        }
        flushBlocks();
        if (e.kind === 'function') { const vars = varsOf(e); if (vars.length) scopes.push({ id: 'env' + e.id, kind: 'closure', name: e.label, vars }); }
        else scopes.push({ id: 'env' + e.id, kind: 'global', name: 'Global', vars: varsOf(e) });
      }
      return { scopes, heap: this.captureHeap(roots) };
    }

    captureHeap(roots) {
      const seen = new Set();
      const list = [];
      const queue = roots.map((r) => [r, 0]);
      while (queue.length && list.length < 30) {
        const [o, d] = queue.shift();
        if (seen.has(o)) continue;
        seen.add(o);
        const kind = kindOf(o);
        const entries = [];
        const add = (k, v) => { const vw = this.view(v); entries.push({ k: String(k), type: vw.type, text: vw.text, ref: vw.ref }); if (isObject(v) && d < 3) queue.push([v, d + 1]); };
        if (Array.isArray(o)) o.slice(0, 16).forEach((v, k) => add(k, v));
        else if (o instanceof VPromise) { entries.push({ k: '[[PromiseState]]', type: 'state', text: o.state, ref: null }); if (o.state !== 'pending') add('[[PromiseResult]]', o.value); }
        else if (isPlain(o)) Object.keys(o).slice(0, 16).forEach((k) => add(k, o[k]));
        list.push({ id: this.idOf(o), kind, label: kind === 'function' ? fnLabel(o) : kind === 'array' ? 'Array(' + o.length + ')' : kind === 'promise' ? 'Promise' : kind === 'error' ? o.name : 'Object', preview: kind === 'function' ? '' : inspect(o, { depth: 1, max: 6 }), entries });
      }
      return list.sort((a, b) => a.id - b.id);
    }
  }

  return InterpreterMemory;
});
