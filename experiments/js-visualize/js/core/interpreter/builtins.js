/** Global objects and functions. */
JB.module('pg.jsVisualize.parts.InterpreterBuiltins', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Native, isCallable, toStr, toNum, truthy, inspect } = V;
  const { Env } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBuiltinPromise = JB.require('pg.jsVisualize.parts.InterpreterBuiltinPromise');

  class InterpreterBuiltins extends InterpreterBuiltinPromise {
    /* =====================================================================
     * Built-ins (a deliberately small, well-behaved standard library)
     * =================================================================== */
    builtins() {
      const lib = {}; // shared by the steps below
      const I = this;
      const env = new Env(null, 'builtin', 'Built-ins');
      lib.nat = (name, impl, opts) => new Native(name, impl, opts);
      lib.obj = (props) => { const o = Object.create(null); Object.assign(o, props); return o; };
      lib.need = (fn, what, node) => { if (!isCallable(fn)) throw I.thrown('TypeError', what + ': ' + inspect(fn) + ' is not a function', node); };
      this.builtinConsole(lib);
      this.builtinTimers(lib);
      this.builtinPromise(lib);
      this.builtinErrorsAndMath(lib);
      this.builtinObjectAndArray(lib);

      const clock = lib.nat('now', (I2) => I2.now);
      const define = (name, value) => env.declare(name, 'builtin', value);
      define('console', lib.consoleObj);
      define('setTimeout', lib.timer('setTimeout', false));
      define('setInterval', lib.timer('setInterval', true));
      define('clearTimeout', lib.clear('clearTimeout'));
      define('clearInterval', lib.clear('clearInterval'));
      define('queueMicrotask', lib.queueMicrotask);
      define('Promise', lib.PromiseCtor);
      ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError'].forEach((n) => define(n, lib.errorCtor(n)));
      define('Math', lib.math);
      define('JSON', lib.json);
      define('Object', lib.objectCtor);
      define('Array', lib.arrayCtor);
      define('String', lib.nat('String', (I2, _t, args) => (args.length ? toStr(args[0], I2.src) : '')));
      define('Number', lib.nat('Number', (I2, _t, args) => (args.length ? toNum(args[0], I2.src) : 0)));
      define('Boolean', lib.nat('Boolean', (I2, _t, args) => truthy(args[0])));
      define('parseInt', lib.nat('parseInt', (I2, _t, args) => parseInt(toStr(args[0]), args[1] === undefined ? undefined : toNum(args[1]))));
      define('parseFloat', lib.nat('parseFloat', (I2, _t, args) => parseFloat(toStr(args[0]))));
      define('isNaN', lib.nat('isNaN', (I2, _t, args) => isNaN(toNum(args[0]))));
      define('Date', lib.obj({ now: clock }));
      define('performance', lib.obj({ now: clock }));
      define('Function', lib.nat('Function', (I2, _t, _a, node) => { throw I2.thrown('EvalError', 'Function() is disabled in this sandbox', node); }));
      define('undefined', undefined);
      define('NaN', NaN);
      define('Infinity', Infinity);
      define('globalThis', lib.obj({}));

      this.methods = this.buildMethods();
      void I;
      return env;
    }
  }

  return InterpreterBuiltins;
});
