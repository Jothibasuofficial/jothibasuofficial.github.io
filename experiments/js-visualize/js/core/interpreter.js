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
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.Interpreter', function (JB) {
    const Emitter = JB.require('core.Emitter');
    const { parse } = JB.require('pg.jsVisualize.parser');
    const { JSError } = JB.require('pg.jsVisualize.lexer');
    const V = JB.require('pg.jsVisualize.values');
    const { Closure, Native, VPromise, PROTO, ERRORS, isCallable, isObject, isPlain, isError, makeError, typeOf, kindOf, toStr, toPrim, toNum, truthy, looseEq, inspect, short, formatArgs, fnLabel } = V;

    /** A JavaScript exception travelling through the interpreted program. */
    class Thrown { constructor(value, line) { this.value = value; this.line = line; } }
    /** Thrown when the step budget is exhausted (infinite loop guard). */
    class StepLimit {}
    const SHORT = { short: true }; // optional-chain short-circuit
    const NORMAL = { type: 'normal' };

    class Env {
      constructor(parent, kind, label) {
        this.parent = parent; this.kind = kind; this.label = label || '';
        this.vars = new Map(); this.id = Env.seq = (Env.seq || 0) + 1;
        this.hasThis = false; this.thisVal = undefined;
      }
      declare(name, kind, value, init) {
        const b = this.vars.get(name);
        if (b && kind === 'var') return b;
        const nb = { kind, value, init: init !== false };
        this.vars.set(name, nb);
        return nb;
      }
      lookup(name) { for (let e = this; e; e = e.parent) { const b = e.vars.get(name); if (b) return b; } return null; }
      /** CreatePerIterationEnvironment: copy loop bindings into a fresh scope. */
      copy() { const e = new Env(this.parent, this.kind, this.label); this.vars.forEach((b, k) => e.vars.set(k, Object.assign({}, b))); return e; }
    }

    const clip = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > (n || 60) ? s.slice(0, (n || 60) - 1) + '…' : s; };

    class Interpreter extends Emitter {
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

      /* =====================================================================
       * Program + event loop
       * =================================================================== */
      *main(ast) {
        const first = ast.body.find((s) => s.type !== 'FunctionDecl' && s.type !== 'Empty');
        const frame = this.pushFrame({ name: '(global)', tag: 'script', env: this.global, line: first ? first.line : 1 });
        const hoisted = this.hoistFunctionScope(ast.body, this.global).concat(this.hoistBlock(ast.body, this.global).filter((n) => n.kind === 'function').map((n) => n.name));
        this.snap('start', { hoisted: hoisted.join(', ') }, first ? first.line : null);
        try {
          yield* this.execStatements(ast.body, this.global, true);
        } catch (e) {
          if (!(e instanceof Thrown)) throw e;
          this.uncaught(e);
        }
        this.stack = [];
        void frame;
        this.phase = 'idle';
        this.snap('script-end', { micro: this.micro.length, macro: this.macro.length, timers: this.webapis.length }, null);
        yield* this.eventLoop();
      }

      *eventLoop() {
        for (;;) {
          yield* this.drainMicrotasks();
          this.reportRejections();
          if (this.macro.length) {
            const job = this.macro.shift();
            this.phase = 'macro';
            this.stats.macro++;
            this.snap('pick-macro', { label: job.label, left: this.macro.length }, job.line);
            yield* this.runJob(job);
            continue;
          }
          if (this.webapis.length) {
            const due = Math.min.apply(null, this.webapis.map((t) => t.due));
            let advanced = due > this.now ? due - this.now : 0;
            this.now = Math.max(this.now, due);
            const ready = this.webapis.filter((t) => t.due <= this.now).sort((a, b) => a.due - b.due || a.order - b.order);
            this.phase = 'timer';
            ready.forEach((t) => {
              this.webapis.splice(this.webapis.indexOf(t), 1);
              this.macro.push(this.timerJob(t));
              this.snap('timer-fire', { label: t.label, delay: t.delay, now: this.now, advanced, id: t.id, interval: t.interval }, t.line);
              advanced = 0;
            });
            continue;
          }
          this.phase = 'done';
          this.snap('done', { logs: this.logs.length, micro: this.stats.micro, macro: this.stats.macro }, null);
          return;
        }
      }

      *drainMicrotasks() {
        while (this.micro.length) {
          const job = this.micro.shift();
          this.phase = 'micro';
          this.stats.micro++;
          this.snap('pick-micro', { label: job.label, left: this.micro.length }, job.line);
          yield* this.runJob(job);
        }
      }

      *runJob(job) {
        try { yield* job.run(); } catch (e) {
          if (!(e instanceof Thrown)) throw e;
          this.uncaught(e);
        }
        this.stack = [];
      }

      uncaught(e) {
        const text = 'Uncaught ' + this.errText(e.value);
        this.log('error', text, e.line);
        this.stack = [];
        this.snap('uncaught', { error: this.errText(e.value) }, e.line || null);
      }

      reportRejections() {
        const list = this.rejections.splice(0);
        list.forEach((p) => {
          if (p.handled) return;
          p.handled = true;
          this.log('error', 'Uncaught (in promise) ' + this.errText(p.value), null);
          this.snap('unhandled', { error: this.errText(p.value), id: p.id }, null);
        });
      }

      errText(v) { return isError(v) ? toStr(v) : inspect(v); }

      /* =====================================================================
       * Snapshots
       * =================================================================== */
      snap(type, params, line, force) {
        if (!force && this.steps.length >= this.opts.maxSteps) throw new StepLimit();
        const top = this.stack[this.stack.length - 1];
        const mem = this.captureMemory();
        const step = {
          i: this.steps.length, type, params: params || {},
          line: line === undefined ? (top ? top.line : null) : line,
          phase: this.phase, now: this.now,
          stack: this.stack.map((f) => ({ id: 'f' + f.id, name: f.name, tag: f.tag, line: f.line })),
          scopes: mem.scopes, heap: mem.heap,
          webapis: this.webapis.map((t) => ({ id: 't' + t.id + '.' + t.order, timerId: t.id, label: t.label, delay: t.delay, start: t.start, due: t.due, line: t.line, interval: t.interval })),
          micro: this.micro.map((j) => ({ id: 'j' + j.id, label: j.label, kind: j.kind, line: j.line })),
          macro: this.macro.map((j) => ({ id: 'j' + j.id, label: j.label, kind: j.kind, line: j.line })),
          logs: this.logs.slice(),
          stats: { micro: this.stats.micro, macro: this.stats.macro, depth: this.stack.length, calls: this.stats.calls },
        };
        this.steps.push(step);
        this.emit('step', step);
        return step;
      }

      idOf(o) {
        let id = this.ids.get(o);
        if (!id) { id = ++this.seq.heap; this.ids.set(o, id); }
        return id;
      }
      alloc(o) { this.idOf(o); return o; }

      view(v) {
        const kind = kindOf(v);
        if (isObject(v)) return { type: kind, text: kind === 'function' ? fnLabel(v) : short(v), ref: this.idOf(v) };
        return { type: kind, text: inspect(v), ref: null };
      }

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

      /* =====================================================================
       * Frames, logging, errors
       * =================================================================== */
      pushFrame(f) {
        f.id = ++this.seq.frame;
        this.stack.push(f);
        if (this.stack.length > this.stats.maxDepth) this.stats.maxDepth = this.stack.length;
        return f;
      }
      popFrame(f) { const k = this.stack.lastIndexOf(f); if (k >= 0) this.stack.splice(k, 1); }
      get top() { return this.stack[this.stack.length - 1]; }
      get line() { const t = this.top; return t ? t.line : null; }
      log(level, text, line) { this.logs.push({ id: 'l' + (++this.seq.log), level, text, line: line || null }); }
      text(node, n) { return node ? clip(this.src.slice(node.start, node.end), n) : ''; }

      thrown(name, msg, node) { return new Thrown(this.alloc(makeError(name, msg)), node ? node.line : this.line); }

      /* =====================================================================
       * Hoisting
       * =================================================================== */
      /** `var` declarations are function-scoped: collect them from nested blocks (not nested functions). */
      hoistFunctionScope(body, env) {
        const names = [];
        const walk = (n) => {
          if (!n || typeof n !== 'object') return;
          switch (n.type) {
            case 'VarDecl': if (n.kind === 'var') n.decls.forEach((d) => { if (!env.vars.has(d.name)) { env.declare(d.name, 'var', undefined); names.push(d.name); } }); return;
            case 'ForOf': case 'ForIn': if (n.kind === 'var' && !env.vars.has(n.name)) { env.declare(n.name, 'var', undefined); names.push(n.name); } walk(n.body); return;
            case 'Block': n.body.forEach(walk); return;
            case 'If': walk(n.cons); walk(n.alt); return;
            case 'For': walk(n.init); walk(n.body); return;
            case 'While': case 'DoWhile': walk(n.body); return;
            case 'Try': walk(n.block); walk(n.handler); walk(n.finalizer); return;
            default:
          }
        };
        body.forEach(walk);
        return names;
      }

      /** let/const enter the TDZ; function declarations are fully initialised up front. */
      hoistBlock(body, env) {
        const out = [];
        body.forEach((s) => {
          if (s.type === 'VarDecl' && s.kind !== 'var') s.decls.forEach((d) => { env.declare(d.name, s.kind, undefined, false); out.push({ name: d.name, kind: s.kind }); });
          if (s.type === 'FunctionDecl') { env.declare(s.name, 'function', this.makeClosure(s, env, s.name)); out.push({ name: s.name, kind: 'function' }); }
        });
        return out;
      }

      makeClosure(node, env, name) {
        const fn = new Closure(node, env, name || node.name || '');
        return this.alloc(fn);
      }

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

      *exec(node, env) {
        const top = this.top;
        if (top && top.tag !== 'native') top.line = node.line;
        switch (node.type) {
          case 'Empty': case 'FunctionDecl': return NORMAL;
          case 'VarDecl': {
            for (const d of node.decls) {
              const value = d.init ? yield* this.eval(d.init, env, d.name) : undefined;
              if (node.kind === 'var') { const b = env.lookup(d.name); if (d.init) b.value = value; }
              else { const b = env.vars.get(d.name) || env.declare(d.name, node.kind, undefined, false); b.value = value; b.init = true; }
              if (top) top.line = d.line;
              this.snap('declare', { name: d.name, kind: node.kind, value: inspect(value), type: kindOf(value), hasInit: !!d.init }, d.line);
            }
            return NORMAL;
          }
          case 'ExprStmt': {
            const before = this.steps.length;
            const e = node.expr;
            const v = yield* this.eval(e, env);
            if (top) top.line = node.line;
            if (e.type === 'Assign' || e.type === 'Update') {
              const target = e.type === 'Assign' ? e.target : e.arg;
              const now = e.type === 'Assign' && e.op === '=' ? v : yield* this.eval(target, env);
              this.snap('assign', { target: this.text(target, 40), op: e.op, value: inspect(now), type: kindOf(now) }, node.line);
            } else if (this.steps.length === before) {
              this.snap('expr', { code: this.text(e), value: inspect(v), type: kindOf(v) }, node.line);
            }
            return NORMAL;
          }
          case 'Return': {
            const value = node.arg ? yield* this.eval(node.arg, env) : undefined;
            if (top) top.line = node.line;
            return { type: 'return', value };
          }
          case 'If': {
            const t = truthy(yield* this.eval(node.test, env));
            if (top) top.line = node.line;
            this.snap('branch', { code: this.text(node.test, 48), result: t, hasElse: !!node.alt }, node.line);
            if (t) return yield* this.execChild(node.cons, env);
            if (node.alt) return yield* this.execChild(node.alt, env);
            return NORMAL;
          }
          case 'Block': return yield* this.execStatements(node.body, new Env(env, 'block'));
          case 'For': return yield* this.execFor(node, env);
          case 'ForOf': case 'ForIn': return yield* this.execForOf(node, env);
          case 'While': case 'DoWhile': {
            let iter = 0;
            for (;;) {
              if (node.type === 'While' || iter > 0) {
                const t = truthy(yield* this.eval(node.test, env));
                if (top) top.line = node.line;
                this.snap('loop-test', { code: this.text(node.test, 48), result: t, iter: iter + 1, loop: node.type === 'While' ? 'while' : 'do…while' }, node.type === 'While' ? node.line : node.endLine);
                if (!t) return NORMAL;
              }
              iter++;
              const c = yield* this.execChild(node.body, env);
              if (c.type === 'break') return NORMAL;
              if (c.type === 'return') return c;
            }
          }
          case 'Break': return { type: 'break' };
          case 'Continue': return { type: 'continue' };
          case 'Throw': {
            const v = yield* this.eval(node.arg, env);
            if (top) top.line = node.line;
            this.snap('throw', { value: this.errText(v) }, node.line);
            throw new Thrown(v, node.line);
          }
          case 'Try': return yield* this.execTry(node, env);
          default: throw new Error('Unknown statement ' + node.type);
        }
      }

      *execChild(node, env) {
        if (node.type === 'Block') return yield* this.execStatements(node.body, new Env(env, 'block'));
        return yield* this.exec(node, env);
      }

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

      /* =====================================================================
       * Expressions
       * =================================================================== */
      lookup(name, env, node) {
        const b = env.lookup(name);
        if (!b) throw this.thrown('ReferenceError', name + ' is not defined', node);
        if (!b.init) throw this.thrown('ReferenceError', 'Cannot access \'' + name + '\' before initialization', node);
        return b;
      }

      *eval(node, env, nameHint) {
        switch (node.type) {
          case 'Literal': return node.value;
          case 'Template': {
            let s = node.quasis[0];
            for (let k = 0; k < node.exprs.length; k++) s += toStr(yield* this.eval(node.exprs[k], env), this.src) + node.quasis[k + 1];
            return s;
          }
          case 'Ident': return this.lookup(node.name, env, node).value;
          case 'This': {
            for (let e = env; e; e = e.parent) if (e.hasThis) return e.thisVal;
            return undefined;
          }
          case 'Array': {
            const arr = [];
            for (const el of node.elements) {
              if (el === null) { arr.length++; continue; }
              if (el.type === 'Spread') { const v = yield* this.eval(el.arg, env); arr.push.apply(arr, this.spread(v, el)); }
              else arr.push(yield* this.eval(el, env));
            }
            return this.alloc(arr);
          }
          case 'Object': {
            const obj = Object.create(null);
            this.alloc(obj);
            for (const p of node.props) {
              if (p.kind === 'spread') { const v = yield* this.eval(p.value, env); if (Array.isArray(v) || typeof v === 'string') Array.from(v).forEach((x, k) => { obj[k] = x; }); else if (isPlain(v)) Object.keys(v).forEach((k) => { obj[k] = v[k]; }); continue; }
              const key = p.computed ? this.propKey(yield* this.eval(p.computed, env)) : p.key;
              obj[key] = yield* this.eval(p.value, env, key);
            }
            return obj;
          }
          case 'Function': {
            const fn = this.makeClosure(node, env, node.name || nameHint);
            if (node.isArrow) fn.thisVal = undefined;
            return fn;
          }
          case 'Unary': {
            if (node.op === 'typeof' && node.arg.type === 'Ident') {
              const b = env.lookup(node.arg.name);
              if (!b) return 'undefined';
            }
            if (node.op === 'delete') {
              if (node.arg.type !== 'Member') return true;
              const obj = yield* this.eval(node.arg.object, env);
              const key = node.arg.computed ? this.propKey(yield* this.eval(node.arg.computed, env)) : node.arg.prop;
              if (isObject(obj) && !isCallable(obj)) delete obj[key];
              return true;
            }
            const v = yield* this.eval(node.arg, env);
            switch (node.op) {
              case 'typeof': return typeOf(v);
              case '!': return !truthy(v);
              case '-': return -toNum(v, this.src);
              case '+': return toNum(v, this.src);
              case '~': return ~toNum(v, this.src);
              case 'void': return undefined;
              default: throw new Error('op ' + node.op);
            }
          }
          case 'Update': {
            const old = toNum(yield* this.eval(node.arg, env), this.src);
            const nv = node.op === '++' ? old + 1 : old - 1;
            yield* this.assignTo(node.arg, env, nv);
            return node.prefix ? nv : old;
          }
          case 'Binary': {
            const a = yield* this.eval(node.left, env);
            const b = yield* this.eval(node.right, env);
            return this.binary(node.op, a, b, node);
          }
          case 'Logical': {
            const a = yield* this.eval(node.left, env);
            if (node.op === '&&') return truthy(a) ? yield* this.eval(node.right, env) : a;
            if (node.op === '||') return truthy(a) ? a : yield* this.eval(node.right, env);
            return a == null ? yield* this.eval(node.right, env) : a;
          }
          case 'Cond': return truthy(yield* this.eval(node.test, env)) ? yield* this.eval(node.cons, env) : yield* this.eval(node.alt, env);
          case 'Assign': return yield* this.evalAssign(node, env);
          case 'Sequence': { let v; for (const e of node.exprs) v = yield* this.eval(e, env); return v; }
          case 'Member': {
            const obj = yield* this.eval(node.object, env);
            if (node.optional && obj == null) throw SHORT;
            const key = node.computed ? this.propKey(yield* this.eval(node.computed, env)) : node.prop;
            return this.getProp(obj, key, node);
          }
          case 'Chain': {
            try { return yield* this.eval(node.expr, env); } catch (e) { if (e === SHORT) return undefined; throw e; }
          }
          case 'Call': return yield* this.evalCall(node, env);
          case 'New': return yield* this.evalNew(node, env);
          case 'Await': {
            const v = yield* this.eval(node.arg, env);
            const p = v instanceof VPromise ? v : this.promiseResolve(v);
            return yield { await: p, node };
          }
          case 'Spread': throw this.thrown('SyntaxError', 'Unexpected spread', node);
          default: throw new Error('Unknown expression ' + node.type);
        }
      }

      spread(v, node) {
        if (Array.isArray(v)) return v.slice();
        if (typeof v === 'string') return Array.from(v);
        throw this.thrown('TypeError', this.text(node.arg, 30) + ' is not iterable', node);
      }

      propKey(k) { return typeof k === 'number' ? String(k) : isObject(k) ? toStr(k, this.src) : String(k); }

      binary(op, a, b, node) {
        const src = this.src;
        switch (op) {
          case '===': return a === b;
          case '!==': return a !== b;
          case '==': return looseEq(a, b, src);
          case '!=': return !looseEq(a, b, src);
          case 'instanceof': return this.instanceOf(a, b, node);
          case 'in': {
            if (!isObject(b)) throw this.thrown('TypeError', 'Cannot use \'in\' operator to search for \'' + toStr(a) + '\' in ' + toStr(b), node);
            const k = this.propKey(a);
            if (Array.isArray(b)) return k === 'length' || (k in b);
            return isPlain(b) ? Object.prototype.hasOwnProperty.call(b, k) : false;
          }
          default: {
            const x = toPrim(a, src), y = toPrim(b, src);
            switch (op) {
              case '+': return x + y;
              case '-': return x - y;
              case '*': return x * y;
              case '/': return x / y;
              case '%': return x % y;
              case '**': return Math.pow(x, y);
              case '<': return x < y;
              case '>': return x > y;
              case '<=': return x <= y;
              case '>=': return x >= y;
              case '&': return x & y;
              case '|': return x | y;
              case '^': return x ^ y;
              case '<<': return x << y;
              case '>>': return x >> y;
              case '>>>': return x >>> y;
              default: throw new Error('op ' + op);
            }
          }
        }
      }

      instanceOf(a, b, node) {
        if (!isCallable(b)) throw this.thrown('TypeError', 'Right-hand side of \'instanceof\' is not callable', node);
        if (b instanceof Native) {
          if (b.name === 'Promise') return a instanceof VPromise;
          if (b.name === 'Array') return Array.isArray(a);
          if (/Error$/.test(b.name)) return isError(a) && (b.name === 'Error' || a.name === b.name);
          if (b.name === 'Object') return isObject(a);
          if (b.name === 'Function') return isCallable(a);
          return false;
        }
        const proto = b.props.prototype;
        for (let p = PROTO.get(a); p; p = PROTO.get(p)) if (p === proto) return true;
        return false;
      }

      *evalAssign(node, env) {
        const t = node.target;
        if (node.op === '=') {
          if (t.type === 'Ident') {
            const v = yield* this.eval(node.value, env, t.name);
            this.setVar(t.name, env, v, t);
            return v;
          }
          const obj = yield* this.eval(t.object, env);
          const key = t.computed ? this.propKey(yield* this.eval(t.computed, env)) : t.prop;
          const v = yield* this.eval(node.value, env);
          this.setProp(obj, key, v, t);
          return v;
        }
        if (node.op === '&&=' || node.op === '||=' || node.op === '??=') {
          const cur = yield* this.eval(t, env);
          const go = node.op === '&&=' ? truthy(cur) : node.op === '||=' ? !truthy(cur) : cur == null;
          if (!go) return cur;
          const v = yield* this.eval(node.value, env);
          yield* this.assignTo(t, env, v);
          return v;
        }
        let obj, key;
        let cur;
        if (t.type === 'Ident') cur = this.lookup(t.name, env, t).value;
        else {
          obj = yield* this.eval(t.object, env);
          key = t.computed ? this.propKey(yield* this.eval(t.computed, env)) : t.prop;
          cur = this.getProp(obj, key, t);
        }
        const rhs = yield* this.eval(node.value, env);
        const v = this.binary(node.op.slice(0, -1), cur, rhs, node);
        if (t.type === 'Ident') this.setVar(t.name, env, v, t); else this.setProp(obj, key, v, t);
        return v;
      }

      *assignTo(target, env, v) {
        if (target.type === 'Ident') { this.setVar(target.name, env, v, target); return; }
        const obj = yield* this.eval(target.object, env);
        const key = target.computed ? this.propKey(yield* this.eval(target.computed, env)) : target.prop;
        this.setProp(obj, key, v, target);
      }

      setVar(name, env, v, node) {
        const b = env.lookup(name);
        if (!b) throw this.thrown('ReferenceError', name + ' is not defined', node);
        if (!b.init) throw this.thrown('ReferenceError', 'Cannot access \'' + name + '\' before initialization', node);
        if (b.kind === 'const') throw this.thrown('TypeError', 'Assignment to constant variable.', node);
        if (b.kind === 'builtin') throw this.thrown('TypeError', 'Cannot assign to read only built-in \'' + name + '\' in this visualizer', node);
        b.value = v;
      }

      getProp(obj, key, node) {
        if (obj == null) throw this.thrown('TypeError', 'Cannot read properties of ' + obj + ' (reading \'' + key + '\')', node);
        const M = this.methods;
        if (typeof obj === 'string') {
          if (key === 'length') return obj.length;
          if (/^\d+$/.test(key)) return obj[key];
          return M.string[key];
        }
        if (typeof obj === 'number') return M.number[key];
        if (typeof obj === 'boolean') return key === 'toString' ? M.number.toString : undefined;
        if (Array.isArray(obj)) {
          if (key === 'length') return obj.length;
          if (/^\d+$/.test(key)) return obj[key];
          return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : M.array[key];
        }
        if (obj instanceof VPromise) return M.promise[key];
        if (isCallable(obj)) {
          if (key in obj.props) return obj.props[key];
          if (key === 'name') return obj.name;
          if (key === 'length') return obj instanceof Closure ? obj.node.params.length : 0;
          if (key === 'prototype' && obj instanceof Closure && !obj.isArrow && !obj.isAsync) {
            const proto = this.alloc(Object.create(null));
            obj.props.prototype = proto;
            return proto;
          }
          return M.fn[key];
        }
        for (let o = obj; o; o = PROTO.get(o)) if (Object.prototype.hasOwnProperty.call(o, key)) return o[key];
        if (isError(obj) && key === 'stack') return toStr(obj) + '\n    at <anonymous>';
        return M.object[key];
      }

      setProp(obj, key, v, node) {
        if (obj == null) throw this.thrown('TypeError', 'Cannot set properties of ' + obj + ' (setting \'' + key + '\')', node);
        if (typeof obj !== 'object' && !isCallable(obj)) throw this.thrown('TypeError', 'Cannot create property \'' + key + '\' on ' + typeOf(obj) + ' \'' + toStr(obj) + '\'', node);
        if (obj instanceof VPromise) return;
        if (isCallable(obj)) { obj.props[key] = v; return; }
        if (Array.isArray(obj) && key === 'length') { obj.length = toNum(v); return; }
        obj[key] = v;
      }

      *evalArgs(list, env) {
        const out = [];
        for (const a of list) {
          if (a.type === 'Spread') out.push.apply(out, this.spread(yield* this.eval(a.arg, env), a));
          else out.push(yield* this.eval(a, env));
        }
        return out;
      }

      *evalCall(node, env) {
        const c = node.callee;
        let fn, thisVal;
        if (c.type === 'Member') {
          thisVal = yield* this.eval(c.object, env);
          if (c.optional && thisVal == null) throw SHORT;
          const key = c.computed ? this.propKey(yield* this.eval(c.computed, env)) : c.prop;
          fn = this.getProp(thisVal, key, c);
        } else {
          fn = yield* this.eval(c, env);
        }
        if (node.optional && fn == null) throw SHORT;
        const args = yield* this.evalArgs(node.args, env);
        if (!isCallable(fn)) throw this.thrown('TypeError', this.text(c, 40) + ' is not a function', node);
        return yield* this.callValue(fn, thisVal, args, node, {});
      }

      *evalNew(node, env) {
        const ctor = yield* this.eval(node.callee, env);
        const args = yield* this.evalArgs(node.args, env);
        if (ctor instanceof Native && ctor.construct) return yield* ctor.construct(this, args, node);
        if (ctor instanceof Closure && !ctor.isArrow && !ctor.isAsync && !ctor.node.isMethod) {
          const obj = this.alloc(Object.create(null));
          const proto = this.getProp(ctor, 'prototype', node);
          if (proto) PROTO.set(obj, proto);
          const r = yield* this.callClosure(ctor, obj, args, node, { isNew: true });
          return isObject(r) ? r : obj;
        }
        throw this.thrown('TypeError', this.text(node.callee, 30) + ' is not a constructor', node);
      }

      /* =====================================================================
       * Calls
       * =================================================================== */
      *callValue(fn, thisVal, args, node, opts) {
        if (fn instanceof Native) {
          if (fn.ctorOnly) throw this.thrown('TypeError', 'Class constructor ' + fn.name + ' cannot be invoked without \'new\'', node);
          let frame = null;
          if (fn.frame) frame = this.pushFrame({ name: fn.frameName || fn.name, tag: 'native', line: node ? node.line : this.line });
          try {
            return fn.gen ? yield* fn.impl(this, thisVal, args, node) : fn.impl(this, thisVal, args, node);
          } finally {
            if (frame) this.popFrame(frame);
          }
        }
        if (fn instanceof Closure) return yield* this.callClosure(fn, thisVal, args, node, opts || {});
        throw this.thrown('TypeError', inspect(fn) + ' is not a function', node);
      }

      frameName(fn, opts) {
        if (fn.name) return fn.name + '()';
        return opts.frameName || '(anonymous)';
      }

      *callClosure(fn, thisVal, args, node, opts) {
        if (this.stack.length >= this.opts.maxDepth) throw this.thrown('RangeError', 'Maximum call stack size exceeded', node);
        const n = fn.node;
        const name = this.frameName(fn, opts);
        const env = new Env(fn.env, 'function', name);
        if (!fn.isArrow) { env.hasThis = true; env.thisVal = thisVal; }
        const frame = this.pushFrame({ name, tag: opts.tag || 'call', env, line: n.line, fn });
        this.stats.calls++;
        try {
          if (n.type === 'Function' && n.name && !n.inferred && !n.isArrow && !n.isMethod) env.declare(n.name, 'function', fn);
          for (let k = 0; k < n.params.length; k++) {
            const p = n.params[k];
            let v = args[k];
            if (v === undefined && p.def) v = yield* this.eval(p.def, env, p.name);
            env.declare(p.name, 'param', v);
          }
          if (n.rest) env.declare(n.rest, 'param', this.alloc(args.slice(n.params.length)));
        } catch (e) { this.popFrame(frame); throw e; }
        const argText = args.map((a) => clip(inspect(a, { depth: 1, max: 4 }), 24)).join(', ');
        if (fn.isAsync) return this.startAsync(fn, frame, env, argText, opts);
        this.snap('call', { name, args: argText, via: opts.tag || 'call', isNew: !!opts.isNew }, n.line);
        let result;
        try { result = yield* this.execBody(fn, env, frame); } catch (e) { this.popFrame(frame); throw e; }
        this.snap('return', { name, value: inspect(result), type: kindOf(result), isNew: !!opts.isNew }, frame.line);
        this.popFrame(frame);
        return result;
      }

      *execBody(fn, env, frame) {
        const n = fn.node;
        if (n.isExpr) { frame.line = n.body.line; return yield* this.eval(n.body, env); }
        this.hoistFunctionScope(n.body.body, env);
        const c = yield* this.execStatements(n.body.body, env);
        if (c.type === 'return') return c.value;
        frame.line = n.body.endLine;
        return undefined;
      }

      /* ---------- async functions ---------- */
      startAsync(fn, frame, env, argText, opts) {
        const promise = this.newPromise();
        frame.promise = promise;
        frame.gen = this.execBody(fn, env, frame);
        this.snap('call', { name: frame.name, args: argText, via: opts.tag || 'call', async: true, id: promise.id }, fn.node.line);
        this.stepAsync(frame, 'next', undefined);
        return promise;
      }

      stepAsync(frame, mode, value) {
        let r;
        try {
          r = mode === 'next' ? frame.gen.next(value) : frame.gen.throw(new Thrown(value, frame.line));
        } catch (e) {
          if (!(e instanceof Thrown)) throw e;
          this.snap('async-throw', { name: frame.name, error: this.errText(e.value), id: frame.promise.id }, frame.line);
          this.popFrame(frame);
          this.rejectPromise(frame.promise, e.value, { line: frame.line });
          return;
        }
        if (r.done) {
          this.snap('return', { name: frame.name, value: inspect(r.value), type: kindOf(r.value), async: true, id: frame.promise.id }, frame.line);
          this.popFrame(frame);
          this.resolvePromise(frame.promise, r.value, { line: frame.line, by: frame.name });
          return;
        }
        const awaited = r.value.await;
        const line = r.value.node.line;
        this.popFrame(frame);
        this.addReaction(awaited, {
          internal: true, kind: 'await', label: frame.name.replace(/\(\)$/, '') + '() resumes', line,
          onFulfilled: (v) => this.resumeAsync(frame, 'next', v),
          onRejected: (e) => this.resumeAsync(frame, 'throw', e),
        });
        this.snap('await', { name: frame.name, value: inspect(awaited, { depth: 1 }), state: awaited.state, id: awaited.id }, line);
      }

      resumeAsync(frame, mode, value) {
        frame.tag = 'microtask';
        this.pushFrame(frame);
        this.snap('resume', { name: frame.name, value: this.errText(value), mode }, frame.line);
        this.stepAsync(frame, mode, value);
      }

      /* =====================================================================
       * Promises (spec-shaped: reactions become PromiseReactionJobs)
       * =================================================================== */
      newPromise() { const p = new VPromise(++this.seq.promise); this.alloc(p); return p; }

      promiseResolve(v) {
        if (v instanceof VPromise) return v;
        const p = this.newPromise();
        this.resolvePromise(p, v, { quiet: true });
        return p;
      }

      enqueueMicro(job) { job.id = ++this.seq.job; this.micro.push(job); return job; }

      addReaction(p, r) {
        p.handled = true;
        if (p.state === 'pending') p.reactions.push(r);
        else this.queueReaction(r, p.state, p.value);
      }

      queueReaction(r, state, value) {
        const label = r.kind === 'reaction' || r.kind === 'finally' ? (state === 'fulfilled' ? r.labelOk : r.labelErr) || r.label : r.label;
        this.enqueueMicro({ kind: r.kind, label, line: r.line, run: () => this.reactionJob(r, state, value) });
      }

      *reactionJob(r, state, value) {
        if (r.internal) { (state === 'fulfilled' ? r.onFulfilled : r.onRejected)(value); return; }
        if (r.kind === 'finally') {
          if (isCallable(r.onFinally)) {
            try { yield* this.callValue(r.onFinally, undefined, [], null, { tag: 'microtask', frameName: 'finally callback' }); } catch (e) {
              if (!(e instanceof Thrown)) throw e;
              this.rejectPromise(r.derived, e.value, { line: r.line }); return;
            }
          }
          if (state === 'fulfilled') this.resolvePromise(r.derived, value, { line: r.line }); else this.rejectPromise(r.derived, value, { line: r.line });
          return;
        }
        const handler = state === 'fulfilled' ? r.onFulfilled : r.onRejected;
        if (!isCallable(handler)) {
          if (state === 'fulfilled') this.resolvePromise(r.derived, value, { line: r.line }); else this.rejectPromise(r.derived, value, { line: r.line });
          return;
        }
        let out;
        try { out = yield* this.callValue(handler, undefined, [value], null, { tag: 'microtask', frameName: state === 'fulfilled' ? r.frameOk : r.frameErr }); } catch (e) {
          if (!(e instanceof Thrown)) throw e;
          this.rejectPromise(r.derived, e.value, { line: r.line }); return;
        }
        this.resolvePromise(r.derived, out, { line: r.line });
      }

      resolvePromise(p, value, meta) {
        if (p.resolved) return;
        if (value === p) { this.rejectPromise(p, this.alloc(makeError('TypeError', 'Chaining cycle detected for promise #<Promise>')), meta); return; }
        p.resolved = true;
        const thenFn = isPlain(value) ? value.then : undefined;
        if (value instanceof VPromise || isCallable(thenFn)) {
          // NewPromiseResolveThenableJob: adopting another promise costs an extra microtask
          const line = (meta && meta.line) || this.line;
          this.enqueueMicro({ kind: 'thenable', label: 'adopt promise #' + (value instanceof VPromise ? value.id : '?') + ' → #' + p.id, line, run: () => this.thenableJob(p, value, thenFn, line) });
          if (meta && meta.user) this.snap('settle', { id: p.id, state: 'adopting', value: inspect(value, { depth: 1 }), queued: 1, user: true }, line);
          return;
        }
        this.settle(p, 'fulfilled', value, meta);
      }

      rejectPromise(p, reason, meta) {
        if (p.resolved) return;
        p.resolved = true;
        this.settle(p, 'rejected', reason, meta);
      }

      *thenableJob(p, thenable, thenFn, line) {
        if (thenable instanceof VPromise) {
          this.addReaction(thenable, { internal: true, kind: 'adopt', label: 'settle promise #' + p.id, line, onFulfilled: (v) => this.settle(p, 'fulfilled', v, { line }), onRejected: (e) => this.settle(p, 'rejected', e, { line }) });
          return;
        }
        const res = this.resolvingFn(p, 'resolve'), rej = this.resolvingFn(p, 'reject');
        p.resolved = false;
        try { yield* this.callValue(thenFn, thenable, [res, rej], null, { tag: 'microtask', frameName: 'then()' }); } catch (e) {
          if (!(e instanceof Thrown)) throw e;
          this.rejectPromise(p, e.value, { line });
        }
      }

      settle(p, state, value, meta) {
        if (p.state !== 'pending') return;
        p.state = state; p.value = value;
        const rs = p.reactions; p.reactions = [];
        rs.forEach((r) => this.queueReaction(r, state, value));
        if (state === 'rejected' && !p.handled) this.rejections.push(p);
        const user = !!(meta && meta.user);
        if ((user || rs.length) && !(meta && meta.quiet)) {
          this.snap('settle', { id: p.id, state, value: this.errText(value), queued: rs.length, user, by: (meta && meta.by) || '' }, (meta && meta.line) || this.line);
        }
      }

      resolvingFn(p, kind) {
        return this.alloc(new Native(kind, (I, _t, args, node) => {
          const line = node ? node.line : I.line;
          if (kind === 'resolve') I.resolvePromise(p, args[0], { user: true, line });
          else I.rejectPromise(p, args[0], { user: true, line });
          return undefined;
        }, { frame: true }));
      }

      /** then / catch / finally share one registration path. */
      registerThen(p, method, args, node) {
        const derived = this.newPromise();
        const line = node ? node.line : this.line;
        const nameOf = (f, fallback) => (f instanceof Closure && f.name ? f.name + '()' : fallback);
        let r;
        if (method === 'finally') {
          const l = nameOf(args[0], 'finally callback');
          r = { kind: 'finally', onFinally: args[0], derived, line: this.fnLine(args[0], line), label: l };
        } else {
          const onF = method === 'then' && isCallable(args[0]) ? args[0] : undefined;
          const onR = method === 'catch' ? (isCallable(args[0]) ? args[0] : undefined) : isCallable(args[1]) ? args[1] : undefined;
          const okName = nameOf(onF, 'then callback'), errName = nameOf(onR, 'catch callback');
          r = {
            kind: 'reaction', onFulfilled: onF, onRejected: onR, derived, line: this.fnLine(onF || onR, line),
            label: okName, labelOk: onF ? okName : 'pass-through (no then handler)', labelErr: onR ? errName : 'pass-through (no catch handler)',
            frameOk: okName, frameErr: errName,
          };
        }
        this.addReaction(p, r);
        const handler = method === 'catch' ? args[0] : args[0];
        this.snap('then-register', { method, id: p.id, state: p.state, label: r.label, derived: derived.id, handler: isCallable(handler) ? clip(fnLabel(handler), 30) : 'undefined' }, line);
        return derived;
      }

      fnLine(f, fallback) { return f instanceof Closure ? f.node.line : fallback; }

      /* =====================================================================
       * Timers
       * =================================================================== */
      addTimer(fn, delay, args, node, interval, id) {
        const d = Math.max(0, Math.floor(toNum(delay)) || 0);
        const t = { id: id || ++this.seq.timer, order: ++this.seq.timerOrder, fn, args, delay: d, start: this.now, due: this.now + d, line: node ? node.line : this.line, interval, label: (fn instanceof Closure && fn.name ? fn.name + '()' : (interval ? 'setInterval' : 'setTimeout') + ' callback'), cleared: false };
        this.webapis.push(t);
        return t;
      }

      timerJob(t) {
        return {
          id: ++this.seq.job, kind: 'timer', label: t.label, line: t.line, timerId: t.id,
          run: function* () {
            if (t.cleared) return;
            if (t.interval) this.addTimer(t.fn, t.delay, t.args, { line: t.line }, true, t.id);
            yield* this.callValue(t.fn, undefined, t.args, null, { tag: 'task', frameName: t.label });
          }.bind(this),
        };
      }

      clearTimer(id) {
        let found = false;
        this.webapis = this.webapis.filter((t) => { if (t.id === id) { t.cleared = true; found = true; return false; } return true; });
        this.macro = this.macro.filter((j) => { if (j.timerId === id) { found = true; return false; } return true; });
        return found;
      }

      /* =====================================================================
       * Built-ins (a deliberately small, well-behaved standard library)
       * =================================================================== */
      builtins() {
        const I = this;
        const env = new Env(null, 'builtin', 'Built-ins');
        const nat = (name, impl, opts) => new Native(name, impl, opts);
        const obj = (props) => { const o = Object.create(null); Object.assign(o, props); return o; };
        const need = (fn, what, node) => { if (!isCallable(fn)) throw I.thrown('TypeError', what + ': ' + inspect(fn) + ' is not a function', node); };

        const logger = (level) => nat(level, (I2, _t, args, node) => {
          const text = formatArgs(args);
          I2.log(level === 'log' || level === 'info' || level === 'debug' ? 'log' : level === 'warn' ? 'warn' : 'error', text, node && node.line);
          I2.snap('log', { text: clip(text, 80), level, method: 'console.' + level }, node ? node.line : I2.line);
          return undefined;
        }, { frame: true, frameName: 'console.' + level });
        const consoleObj = obj({ log: logger('log'), info: logger('info'), warn: logger('warn'), error: logger('error'), debug: logger('debug') });

        const timer = (name, interval) => nat(name, (I2, _t, args, node) => {
          need(args[0], name, node);
          const t = I2.addTimer(args[0], args[1], args.slice(2), node, interval);
          I2.snap('timer-register', { fn: name, label: t.label, delay: t.delay, id: t.id, interval }, node ? node.line : I2.line);
          return t.id;
        }, { frame: true });
        const clear = (name) => nat(name, (I2, _t, args, node) => {
          const ok = I2.clearTimer(toNum(args[0]));
          I2.snap('timer-clear', { fn: name, id: toNum(args[0]), found: ok }, node ? node.line : I2.line);
          return undefined;
        }, { frame: true });

        const queueMicrotask = nat('queueMicrotask', (I2, _t, args, node) => {
          need(args[0], 'queueMicrotask', node);
          const fn = args[0];
          const label = fn instanceof Closure && fn.name ? fn.name + '()' : 'queueMicrotask callback';
          I2.enqueueMicro({ kind: 'queueMicrotask', label, line: I2.fnLine(fn, node ? node.line : I2.line), run: () => I2.callValue(fn, undefined, [], null, { tag: 'microtask', frameName: label }) });
          I2.snap('micro-register', { label }, node ? node.line : I2.line);
          return undefined;
        }, { frame: true });

        /* ---------- Promise ---------- */
        const PromiseCtor = nat('Promise', null, {
          ctorOnly: true,
          construct: function* (I2, args, node) {
            const exec = args[0];
            if (!isCallable(exec)) throw I2.thrown('TypeError', 'Promise resolver ' + inspect(exec) + ' is not a function', node);
            const p = I2.newPromise();
            I2.snap('promise-new', { id: p.id }, node.line);
            try {
              yield* I2.callValue(exec, undefined, [I2.resolvingFn(p, 'resolve'), I2.resolvingFn(p, 'reject')], node, { frameName: 'executor', tag: 'call' });
            } catch (e) {
              if (!(e instanceof Thrown)) throw e;
              I2.rejectPromise(p, e.value, { user: true, line: node.line });
            }
            return p;
          },
        });
        PromiseCtor.props.resolve = nat('resolve', (I2, _t, args) => I2.promiseResolve(args[0]));
        PromiseCtor.props.reject = nat('reject', (I2, _t, args) => { const p = I2.newPromise(); I2.rejectPromise(p, args[0], { quiet: true }); return p; });
        const combinator = (name) => nat(name, (I2, _t, args, node) => {
          const list = args[0];
          if (!Array.isArray(list)) throw I2.thrown('TypeError', inspect(list) + ' is not iterable (Promise.' + name + ' needs an array here)', node);
          const result = I2.newPromise();
          const values = I2.alloc(new Array(list.length));
          let remaining = list.length;
          const line = node ? node.line : I2.line;
          if (!remaining && name !== 'race') I2.resolvePromise(result, values, { line });
          list.forEach((item, k) => {
            const p = I2.promiseResolve(item);
            I2.addReaction(p, {
              internal: true, kind: 'reaction', label: 'Promise.' + name + ' [' + k + ']', line,
              onFulfilled: (v) => {
                if (name === 'race') { I2.resolvePromise(result, v, { line }); return; }
                if (name === 'allSettled') { const o = I2.alloc(Object.create(null)); o.status = 'fulfilled'; o.value = v; values[k] = o; } else values[k] = v;
                if (--remaining === 0) I2.resolvePromise(result, values, { line });
              },
              onRejected: (e) => {
                if (name === 'allSettled') { const o = I2.alloc(Object.create(null)); o.status = 'rejected'; o.reason = e; values[k] = o; if (--remaining === 0) I2.resolvePromise(result, values, { line }); return; }
                I2.rejectPromise(result, e, { line });
              },
            });
          });
          return result;
        });
        ['all', 'race', 'allSettled'].forEach((n) => { PromiseCtor.props[n] = combinator(n); });

        /* ---------- Errors ---------- */
        const errorCtor = (name) => {
          const make = (I2, args) => I2.alloc(makeError(name, args[0] === undefined ? '' : toStr(args[0], I2.src)));
          return nat(name, (I2, _t, args) => make(I2, args), { construct: function* (I2, args) { return make(I2, args); } });
        };

        /* ---------- Math / JSON / misc ---------- */
        const math = obj({ PI: Math.PI, E: Math.E });
        ['floor', 'ceil', 'round', 'abs', 'sqrt', 'pow', 'max', 'min', 'trunc', 'sign', 'cbrt', 'log', 'exp', 'sin', 'cos', 'hypot'].forEach((m) => {
          math[m] = nat(m, (I2, _t, args) => Math[m].apply(null, args.map((a) => toNum(a, I2.src))));
        });
        math.random = nat('random', (I2) => I2.rand());

        const json = obj({
          stringify: nat('stringify', (I2, _t, args) => I2.jsonStringify(args[0], args[2])),
          parse: nat('parse', (I2, _t, args, node) => {
            try { return I2.fromNative(JSON.parse(toStr(args[0]))); } catch (e) { throw I2.thrown('SyntaxError', e.message, node); }
          }),
        });

        const objectCtor = nat('Object', (I2, _t, args) => (isObject(args[0]) ? args[0] : I2.alloc(Object.create(null))));
        objectCtor.props.keys = nat('keys', (I2, _t, args) => I2.alloc(Array.isArray(args[0]) ? Object.keys(args[0]) : isPlain(args[0]) ? Object.keys(args[0]) : typeof args[0] === 'string' ? Object.keys(Array.from(args[0])) : []));
        objectCtor.props.values = nat('values', (I2, _t, args) => I2.alloc(Array.isArray(args[0]) ? args[0].slice() : isPlain(args[0]) ? Object.keys(args[0]).map((k) => args[0][k]) : []));
        objectCtor.props.entries = nat('entries', (I2, _t, args) => I2.alloc((isPlain(args[0]) || Array.isArray(args[0]) ? Object.keys(args[0]) : []).map((k) => I2.alloc([k, args[0][k]]))));
        objectCtor.props.assign = nat('assign', (I2, _t, args) => { const t = args[0]; args.slice(1).forEach((s) => { if (isPlain(s)) Object.keys(s).forEach((k) => { t[k] = s[k]; }); }); return t; });
        objectCtor.props.freeze = nat('freeze', (I2, _t, args) => args[0]);

        const arrayCtor = nat('Array', (I2, _t, args) => I2.alloc(args.length === 1 && typeof args[0] === 'number' ? new Array(args[0]) : args.slice()), { construct: function* (I2, args) { return I2.alloc(args.length === 1 && typeof args[0] === 'number' ? new Array(args[0]) : args.slice()); } });
        arrayCtor.props.isArray = nat('isArray', (I2, _t, args) => Array.isArray(args[0]));
        arrayCtor.props.from = nat('from', function* (I2, _t, args, node) {
          const src = args[0];
          let arr = Array.isArray(src) || typeof src === 'string' ? Array.from(src) : isPlain(src) && typeof src.length === 'number' ? new Array(src.length).fill(undefined) : [];
          if (isCallable(args[1])) { const out = []; for (let k = 0; k < arr.length; k++) out.push(yield* I2.callValue(args[1], undefined, [arr[k], k], node, { frameName: 'mapFn' })); arr = out; }
          return I2.alloc(arr);
        }, { gen: true });
        arrayCtor.props.of = nat('of', (I2, _t, args) => I2.alloc(args.slice()));

        const clock = nat('now', (I2) => I2.now);
        const define = (name, value) => env.declare(name, 'builtin', value);
        define('console', consoleObj);
        define('setTimeout', timer('setTimeout', false));
        define('setInterval', timer('setInterval', true));
        define('clearTimeout', clear('clearTimeout'));
        define('clearInterval', clear('clearInterval'));
        define('queueMicrotask', queueMicrotask);
        define('Promise', PromiseCtor);
        ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError'].forEach((n) => define(n, errorCtor(n)));
        define('Math', math);
        define('JSON', json);
        define('Object', objectCtor);
        define('Array', arrayCtor);
        define('String', nat('String', (I2, _t, args) => (args.length ? toStr(args[0], I2.src) : '')));
        define('Number', nat('Number', (I2, _t, args) => (args.length ? toNum(args[0], I2.src) : 0)));
        define('Boolean', nat('Boolean', (I2, _t, args) => truthy(args[0])));
        define('parseInt', nat('parseInt', (I2, _t, args) => parseInt(toStr(args[0]), args[1] === undefined ? undefined : toNum(args[1]))));
        define('parseFloat', nat('parseFloat', (I2, _t, args) => parseFloat(toStr(args[0]))));
        define('isNaN', nat('isNaN', (I2, _t, args) => isNaN(toNum(args[0]))));
        define('Date', obj({ now: clock }));
        define('performance', obj({ now: clock }));
        define('Function', nat('Function', (I2, _t, _a, node) => { throw I2.thrown('EvalError', 'Function() is disabled in this sandbox', node); }));
        define('undefined', undefined);
        define('NaN', NaN);
        define('Infinity', Infinity);
        define('globalThis', obj({}));

        this.methods = this.buildMethods();
        void I;
        return env;
      }

      jsonStringify(v, indent) {
        const conv = (x, seen) => {
          if (x === undefined || isCallable(x)) return undefined;
          if (x instanceof VPromise) return {};
          if (Array.isArray(x)) { if (seen.has(x)) throw this.thrown('TypeError', 'Converting circular structure to JSON'); seen.add(x); const r = x.map((e) => { const c = conv(e, seen); return c === undefined ? null : c; }); seen.delete(x); return r; }
          if (isPlain(x)) { if (seen.has(x)) throw this.thrown('TypeError', 'Converting circular structure to JSON'); seen.add(x); const r = {}; (isError(x) ? [] : Object.keys(x)).forEach((k) => { const c = conv(x[k], seen); if (c !== undefined) r[k] = c; }); seen.delete(x); return r; }
          return x;
        };
        const out = JSON.stringify(conv(v, new Set()), null, typeof indent === 'number' ? indent : typeof indent === 'string' ? indent : undefined);
        return out;
      }

      fromNative(x) {
        if (Array.isArray(x)) return this.alloc(x.map((e) => this.fromNative(e)));
        if (x && typeof x === 'object') { const o = this.alloc(Object.create(null)); Object.keys(x).forEach((k) => { o[k] = this.fromNative(x[k]); }); return o; }
        return x;
      }

      buildMethods() {
        const nat = (name, impl, opts) => new Native(name, impl, opts);
        const gen = (name, impl) => new Native(name, impl, { gen: true });
        const arr = (I, t, node, name) => { if (!Array.isArray(t)) throw I.thrown('TypeError', 'Array.prototype.' + name + ' called on non-array', node); return t; };
        const cb = (I, f, name, node) => { if (!isCallable(f)) throw I.thrown('TypeError', inspect(f) + ' is not a function', node); return f; };
        const call = (I, f, args, node) => I.callValue(f, undefined, args, node, { frameName: 'callback' });
        const S = (I, v) => toStr(v, I.src);

        const array = Object.create(null);
        array.push = nat('push', (I, t, a, n) => arr(I, t, n, 'push').push.apply(t, a));
        array.pop = nat('pop', (I, t, a, n) => arr(I, t, n, 'pop').pop());
        array.shift = nat('shift', (I, t, a, n) => arr(I, t, n, 'shift').shift());
        array.unshift = nat('unshift', (I, t, a, n) => arr(I, t, n, 'unshift').unshift.apply(t, a));
        array.join = nat('join', (I, t, a, n) => arr(I, t, n, 'join').map((x) => (x == null ? '' : S(I, x))).join(a[0] === undefined ? ',' : S(I, a[0])));
        array.indexOf = nat('indexOf', (I, t, a, n) => arr(I, t, n, 'indexOf').indexOf(a[0], a[1]));
        array.lastIndexOf = nat('lastIndexOf', (I, t, a, n) => arr(I, t, n, 'lastIndexOf').lastIndexOf(a[0]));
        array.includes = nat('includes', (I, t, a, n) => arr(I, t, n, 'includes').includes(a[0], a[1]));
        array.slice = nat('slice', (I, t, a, n) => I.alloc(arr(I, t, n, 'slice').slice(a[0], a[1])));
        array.splice = nat('splice', (I, t, a, n) => I.alloc(arr(I, t, n, 'splice').splice.apply(t, a.length ? [toNum(a[0]), a.length > 1 ? toNum(a[1]) : t.length].concat(a.slice(2)) : [])));
        array.concat = nat('concat', (I, t, a, n) => I.alloc(arr(I, t, n, 'concat').concat.apply(t, a)));
        array.reverse = nat('reverse', (I, t, a, n) => arr(I, t, n, 'reverse').reverse());
        array.fill = nat('fill', (I, t, a, n) => arr(I, t, n, 'fill').fill(a[0], a[1], a[2]));
        array.at = nat('at', (I, t, a, n) => { const k = toNum(a[0]); return arr(I, t, n, 'at')[k < 0 ? t.length + k : k]; });
        array.toString = nat('toString', (I, t) => S(I, t));
        array.flat = nat('flat', (I, t, a, n) => I.alloc(arr(I, t, n, 'flat').flat(a[0] === undefined ? 1 : toNum(a[0]))));
        array.forEach = gen('forEach', function* (I, t, a, n) { arr(I, t, n, 'forEach'); const f = cb(I, a[0], 'forEach', n); for (let k = 0; k < t.length; k++) if (k in t) yield* call(I, f, [t[k], k, t], n); return undefined; });
        array.map = gen('map', function* (I, t, a, n) { arr(I, t, n, 'map'); const f = cb(I, a[0], 'map', n); const out = I.alloc(new Array(t.length)); for (let k = 0; k < t.length; k++) if (k in t) out[k] = yield* call(I, f, [t[k], k, t], n); return out; });
        array.filter = gen('filter', function* (I, t, a, n) { arr(I, t, n, 'filter'); const f = cb(I, a[0], 'filter', n); const out = I.alloc([]); for (let k = 0; k < t.length; k++) if (k in t && truthy(yield* call(I, f, [t[k], k, t], n))) out.push(t[k]); return out; });
        array.find = gen('find', function* (I, t, a, n) { arr(I, t, n, 'find'); const f = cb(I, a[0], 'find', n); for (let k = 0; k < t.length; k++) if (truthy(yield* call(I, f, [t[k], k, t], n))) return t[k]; return undefined; });
        array.findIndex = gen('findIndex', function* (I, t, a, n) { arr(I, t, n, 'findIndex'); const f = cb(I, a[0], 'findIndex', n); for (let k = 0; k < t.length; k++) if (truthy(yield* call(I, f, [t[k], k, t], n))) return k; return -1; });
        array.some = gen('some', function* (I, t, a, n) { arr(I, t, n, 'some'); const f = cb(I, a[0], 'some', n); for (let k = 0; k < t.length; k++) if (truthy(yield* call(I, f, [t[k], k, t], n))) return true; return false; });
        array.every = gen('every', function* (I, t, a, n) { arr(I, t, n, 'every'); const f = cb(I, a[0], 'every', n); for (let k = 0; k < t.length; k++) if (!truthy(yield* call(I, f, [t[k], k, t], n))) return false; return true; });
        array.reduce = gen('reduce', function* (I, t, a, n) {
          arr(I, t, n, 'reduce'); const f = cb(I, a[0], 'reduce', n);
          let k = 0, acc;
          if (a.length > 1) acc = a[1]; else { if (!t.length) throw I.thrown('TypeError', 'Reduce of empty array with no initial value', n); acc = t[0]; k = 1; }
          for (; k < t.length; k++) acc = yield* call(I, f, [acc, t[k], k, t], n);
          return acc;
        });
        array.sort = gen('sort', function* (I, t, a, n) {
          arr(I, t, n, 'sort');
          const f = a[0];
          // insertion sort so a user comparator runs through the interpreter (stable, like V8's TimSort)
          for (let k = 1; k < t.length; k++) {
            const x = t[k]; let j = k - 1;
            for (; j >= 0; j--) {
              const c = isCallable(f) ? toNum(yield* call(I, f, [t[j], x], n)) : (S(I, t[j]) > S(I, x) ? 1 : -1);
              if (c > 0) t[j + 1] = t[j]; else break;
            }
            t[j + 1] = x;
          }
          return t;
        });

        const string = Object.create(null);
        const strM = (name, fn) => { string[name] = nat(name, (I, t, a) => fn(I, String(t), a)); };
        strM('toUpperCase', (I, s) => s.toUpperCase());
        strM('toLowerCase', (I, s) => s.toLowerCase());
        strM('trim', (I, s) => s.trim());
        strM('trimStart', (I, s) => s.trimStart());
        strM('trimEnd', (I, s) => s.trimEnd());
        strM('includes', (I, s, a) => s.includes(S(I, a[0]), a[1]));
        strM('startsWith', (I, s, a) => s.startsWith(S(I, a[0])));
        strM('endsWith', (I, s, a) => s.endsWith(S(I, a[0])));
        strM('indexOf', (I, s, a) => s.indexOf(S(I, a[0]), a[1]));
        strM('slice', (I, s, a) => s.slice(a[0], a[1]));
        strM('substring', (I, s, a) => s.substring(a[0], a[1]));
        strM('charAt', (I, s, a) => s.charAt(a[0] || 0));
        strM('at', (I, s, a) => { const k = toNum(a[0]); return s[k < 0 ? s.length + k : k]; });
        strM('split', (I, s, a) => I.alloc(a[0] === undefined ? [s] : s.split(S(I, a[0]), a[1])));
        strM('padStart', (I, s, a) => s.padStart(toNum(a[0]), a[1] === undefined ? ' ' : S(I, a[1])));
        strM('padEnd', (I, s, a) => s.padEnd(toNum(a[0]), a[1] === undefined ? ' ' : S(I, a[1])));
        strM('repeat', (I, s, a) => s.repeat(toNum(a[0])));
        strM('replace', (I, s, a) => s.replace(S(I, a[0]), () => S(I, a[1])));
        strM('replaceAll', (I, s, a) => s.split(S(I, a[0])).join(S(I, a[1])));
        strM('concat', (I, s, a) => s.concat.apply(s, a.map((x) => S(I, x))));
        strM('toString', (I, s) => s);

        const number = Object.create(null);
        number.toFixed = nat('toFixed', (I, t, a) => Number(t).toFixed(a[0] || 0));
        number.toString = nat('toString', (I, t, a) => (typeof t === 'number' ? t.toString(a[0] || 10) : String(t)));

        const promise = Object.create(null);
        const thenLike = (method) => nat(method, (I, t, a, n) => {
          if (!(t instanceof VPromise)) throw I.thrown('TypeError', 'Method Promise.prototype.' + method + ' called on incompatible receiver ' + inspect(t), n);
          return I.registerThen(t, method, a, n);
        }, { frame: true, frameName: 'promise.' + method });
        promise.then = thenLike('then');
        promise.catch = thenLike('catch');
        promise.finally = thenLike('finally');

        const object = Object.create(null);
        object.hasOwnProperty = nat('hasOwnProperty', (I, t, a) => isPlain(t) && Object.prototype.hasOwnProperty.call(t, I.propKey(a[0])));
        object.toString = nat('toString', (I, t) => S(I, t));

        const fn = Object.create(null);
        fn.call = gen('call', function* (I, t, a, n) { return yield* I.callValue(t, a[0], a.slice(1), n, {}); });
        fn.apply = gen('apply', function* (I, t, a, n) { return yield* I.callValue(t, a[0], Array.isArray(a[1]) ? a[1] : [], n, {}); });
        fn.bind = nat('bind', (I, t, a) => {
          const target = t, bound = a[0], pre = a.slice(1);
          const b = new Native('bound ' + (target.name || ''), function* (I2, _t, args, n) { return yield* I2.callValue(target, bound, pre.concat(args), n, {}); }, { gen: true });
          return I.alloc(b);
        });
        fn.toString = nat('toString', (I, t) => S(I, t));

        return { array, string, number, promise, object, fn };
      }
    }

    Interpreter.Env = Env;
    Interpreter.Thrown = Thrown;
    void ERRORS;
    return Interpreter;
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
