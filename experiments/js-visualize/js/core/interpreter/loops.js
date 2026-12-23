/** Loops. */
JB.module('pg.jsVisualize.parts.InterpreterLoops', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isPlain, truthy, inspect } = V;
  const { Env, NORMAL } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBlocks = JB.require('pg.jsVisualize.parts.InterpreterBlocks');

  class InterpreterLoops extends InterpreterBlocks {
    *execFor(node, env) {
      const top = this.top;
      const lexical = node.init && node.init.type === 'VarDecl' && node.init.kind !== 'var';
      let loopEnv = lexical ? new Env(env, 'block') : env;
      const frame = this.stack.slice().reverse().find((f) => f.env);
      const prevEnv = frame ? frame.env : null;
      try {
        if (node.init) {
          if (lexical) { this.hoistBlock([node.init], loopEnv); if (frame) frame.env = loopEnv; }
          yield* this.exec(node.init, loopEnv);
        }
        let iter = 0;
        if (lexical) { loopEnv = loopEnv.copy(); if (frame) frame.env = loopEnv; }
        for (;;) {
          if (node.test) {
            const t = truthy(yield* this.eval(node.test, loopEnv));
            if (top) top.line = node.line;
            this.snap('loop-test', { code: this.text(node.test, 48), result: t, iter: iter + 1, loop: 'for' }, node.line);
            if (!t) break;
          }
          iter++;
          const c = yield* this.execChild(node.body, loopEnv);
          if (c.type === 'break') break;
          if (c.type === 'return') return c;
          if (lexical) { loopEnv = loopEnv.copy(); if (frame) frame.env = loopEnv; }
          if (node.update) { if (top) top.line = node.line; yield* this.eval(node.update, loopEnv); }
        }
        return NORMAL;
      } finally {
        if (frame) frame.env = prevEnv;
      }
    }

    *execForOf(node, env) {
      const top = this.top;
      const right = yield* this.eval(node.right, env);
      let items;
      if (node.type === 'ForOf') {
        if (Array.isArray(right)) items = null; // iterate live, like the array iterator does
        else if (typeof right === 'string') items = Array.from(right);
        else throw this.thrown('TypeError', this.text(node.right, 30) + ' is not iterable', node);
      } else {
        items = right == null ? [] : Array.isArray(right) || typeof right === 'string' ? Object.keys(Array.from(right)) : isPlain(right) ? Object.keys(right) : [];
      }
      const frame = this.stack.slice().reverse().find((f) => f.env);
      const prevEnv = frame ? frame.env : null;
      try {
        for (let k = 0; ; k++) {
          const list = items || right;
          if (k >= list.length) break;
          const value = list[k];
          let iterEnv = env;
          if (node.kind === 'var') env.lookup(node.name).value = value;
          else { iterEnv = new Env(env, 'block'); iterEnv.declare(node.name, node.kind, value); }
          if (frame) frame.env = iterEnv;
          if (top) top.line = node.line;
          this.snap('loop-of', { name: node.name, value: inspect(value), index: k, loop: node.type === 'ForOf' ? 'for…of' : 'for…in' }, node.line);
          const c = yield* this.execChild(node.body, iterEnv);
          if (c.type === 'break') break;
          if (c.type === 'return') return c;
        }
        return NORMAL;
      } finally {
        if (frame) frame.env = prevEnv;
      }
    }
  }

  return InterpreterLoops;
});
