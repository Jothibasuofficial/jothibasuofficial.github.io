/**
 * Interpreter: executes a program and records a step-by-step timeline of the
 * JavaScript runtime: call stack, scopes, heap, Web APIs (timers), the
 * microtask and macrotask queues, the event loop phase and console output.
 *
 * Why an interpreter instead of eval? Tracing real execution with eval cannot
 * observe the call stack or the queues, and it runs untrusted code on the page.
 * This tree-walking interpreter is sandboxed (no access to the page), fully
 * deterministic (virtual clock, seeded Math.random) and models the parts of the
 * spec that the visualizer teaches:
 *   - execution contexts / frames, hoisting, TDZ, block scope and per-iteration `let`
 *   - promise jobs (then/catch/finally, resolve-with-thenable costs an extra tick)
 *   - async/await (an await always resumes in a later microtask)
 *   - HTML event loop: run a task, then drain ALL microtasks, then the next task;
 *     timers sit in the Web APIs area until their delay elapses
 * Statements and expressions are generators so an `await` can suspend an async
 * function mid-way; the event loop resumes it later.
 *
 *   const r = new Interpreter().run(source);   // { steps, error, limited }
 *
 * Pure and DOM-free; extends Emitter and emits 'step' for each snapshot.
 */
JB.module('pg.jsVisualize.Interpreter', (JB) => {
  const { parse } = JB.require('pg.jsVisualize.parser');
  const { JSError } = JB.require('pg.jsVisualize.lexer');
  const { StepLimit, Thrown, Env } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBuiltinLibrary = JB.require('pg.jsVisualize.parts.InterpreterBuiltinLibrary');

  class Interpreter extends InterpreterBuiltinLibrary {
    constructor(opts) {
      super();
      this.opts = Object.assign({ maxSteps: 2500, maxDepth: 100, seed: 7 }, opts);
    }

    /* =====================================================================
     * Public API
     * =================================================================== */
    run(source) {
      this.src = String(source == null ? '' : source);
      this.steps = []; this.logs = []; this.stack = [];
      this.micro = []; this.macro = []; this.webapis = [];
      this.rejections = [];
      this.now = 0; this.phase = 'script'; Env.seq = 0;
      this.seq = { frame: 0, job: 0, timer: 0, log: 0, heap: 0, promise: 0, timerOrder: 0 };
      this.stats = { micro: 0, macro: 0, maxDepth: 0, calls: 0 };
      this.ids = new WeakMap();
      this.limited = false;
      this.rand = JB.math.rng(this.opts.seed);
      let ast;
      try { ast = parse(this.src); } catch (e) {
        if (e instanceof JSError) return { steps: [], error: { name: e.name, message: e.message, line: e.line, col: e.col, phase: 'parse' }, limited: false };
        throw e;
      }
      this.global = new Env(this.builtins(), 'global', 'Global');
      try {
        const g = this.main(ast);
        let r = g.next();
        while (!r.done) r = g.next(); // the top level never awaits; guard anyway
      } catch (e) {
        if (e instanceof StepLimit) {
          this.limited = true;
          this.stack = [];
          this.phase = 'done';
          this.snap('limit', { max: this.opts.maxSteps }, null, true);
        } else if (e instanceof Thrown) {
          this.snap('uncaught', { error: this.errText(e.value) }, e.line || null, true);
        } else {
          return { steps: this.steps, error: { name: 'InternalError', message: 'The visualizer could not trace this program (' + (e && e.message) + ')', line: 0, col: 0, phase: 'run' }, limited: false };
        }
      }
      return { steps: this.steps, error: null, limited: this.limited };
    }
  }

  Interpreter.Env = Env;
  Interpreter.Thrown = Thrown;
  return Interpreter;
});
