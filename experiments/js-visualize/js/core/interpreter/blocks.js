/** Blocks and try. */
JB.module('pg.jsVisualize.parts.InterpreterBlocks', (JB) => {
  const { Thrown, Env, NORMAL } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterStatements = JB.require('pg.jsVisualize.parts.InterpreterStatements');

  class InterpreterBlocks extends InterpreterStatements {
    /* =====================================================================
     * Statements
     * =================================================================== */
    *execStatements(body, env, hoisted) {
      if (!hoisted) this.hoistBlock(body, env);
      const frame = this.stack.slice().reverse().find((f) => f.env);
      const prevEnv = frame ? frame.env : null;
      if (frame) frame.env = env;
      try {
        for (const s of body) {
          const c = yield* this.exec(s, env);
          if (c.type !== 'normal') return c;
        }
        return NORMAL;
      } finally {
        if (frame) frame.env = prevEnv;
      }
    }

    *execChild(node, env) {
      if (node.type === 'Block') return yield* this.execStatements(node.body, new Env(env, 'block'));
      return yield* this.exec(node, env);
    }

    *execTry(node, env) {
      let completion = NORMAL, pending = null;
      try {
        completion = yield* this.execStatements(node.block.body, new Env(env, 'block'));
      } catch (e) {
        if (!(e instanceof Thrown)) throw e;
        if (node.handler) {
          try {
            const cenv = new Env(env, 'block');
            if (node.param) cenv.declare(node.param, 'let', e.value);
            const top = this.top;
            if (top) top.line = node.handler.line;
            this.snap('catch', { name: node.param || '', value: this.errText(e.value) }, node.handler.line);
            completion = yield* this.execStatements(node.handler.body, cenv);
          } catch (e2) {
            if (!(e2 instanceof Thrown)) throw e2;
            pending = e2;
          }
        } else pending = e;
      }
      if (node.finalizer) {
        const f = yield* this.execStatements(node.finalizer.body, new Env(env, 'block'));
        if (f.type !== 'normal') return f;
      }
      if (pending) throw pending;
      return completion;
    }
  }

  return InterpreterBlocks;
});
