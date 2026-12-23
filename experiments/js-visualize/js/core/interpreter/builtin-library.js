/** console, timers, errors, Math, Object and Array. */
JB.module('pg.jsVisualize.parts.InterpreterBuiltinLibrary', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Closure, isCallable, isObject, isPlain, makeError, toStr, toNum, formatArgs } = V;
  const { clip } = JB.require('pg.jsVisualize.parts.InterpreterKit');
  const InterpreterBuiltins = JB.require('pg.jsVisualize.parts.InterpreterBuiltins');

  class InterpreterBuiltinLibrary extends InterpreterBuiltins {
    builtinConsole(lib) {
      const logger = (level) => lib.nat(level, (I2, _t, args, node) => {
        const text = formatArgs(args);
        I2.log(level === 'log' || level === 'info' || level === 'debug' ? 'log' : level === 'warn' ? 'warn' : 'error', text, node && node.line);
        I2.snap('log', { text: clip(text, 80), level, method: 'console.' + level }, node ? node.line : I2.line);
        return undefined;
      }, { frame: true, frameName: 'console.' + level });
      lib.consoleObj = lib.obj({ log: logger('log'), info: logger('info'), warn: logger('warn'), error: logger('error'), debug: logger('debug') });
    }

    builtinTimers(lib) {
      lib.timer = (name, interval) => lib.nat(name, (I2, _t, args, node) => {
        lib.need(args[0], name, node);
        const t = I2.addTimer(args[0], args[1], args.slice(2), node, interval);
        I2.snap('timer-register', { fn: name, label: t.label, delay: t.delay, id: t.id, interval }, node ? node.line : I2.line);
        return t.id;
      }, { frame: true });
      lib.clear = (name) => lib.nat(name, (I2, _t, args, node) => {
        const ok = I2.clearTimer(toNum(args[0]));
        I2.snap('timer-clear', { fn: name, id: toNum(args[0]), found: ok }, node ? node.line : I2.line);
        return undefined;
      }, { frame: true });

      lib.queueMicrotask = lib.nat('queueMicrotask', (I2, _t, args, node) => {
        lib.need(args[0], 'queueMicrotask', node);
        const fn = args[0];
        const label = fn instanceof Closure && fn.name ? fn.name + '()' : 'queueMicrotask callback';
        I2.enqueueMicro({ kind: 'queueMicrotask', label, line: I2.fnLine(fn, node ? node.line : I2.line), run: () => I2.callValue(fn, undefined, [], null, { tag: 'microtask', frameName: label }) });
        I2.snap('micro-register', { label }, node ? node.line : I2.line);
        return undefined;
      }, { frame: true });
    }

    builtinErrorsAndMath(lib) {
      /* ---------- Errors ---------- */
      lib.errorCtor = (name) => {
        const make = (I2, args) => I2.alloc(makeError(name, args[0] === undefined ? '' : toStr(args[0], I2.src)));
        return lib.nat(name, (I2, _t, args) => make(I2, args), { construct: function* (I2, args) { return make(I2, args); } });
      };

      /* ---------- Math / JSON / misc ---------- */
      lib.math = lib.obj({ PI: Math.PI, E: Math.E });
      ['floor', 'ceil', 'round', 'abs', 'sqrt', 'pow', 'max', 'min', 'trunc', 'sign', 'cbrt', 'log', 'exp', 'sin', 'cos', 'hypot'].forEach((m) => {
        lib.math[m] = lib.nat(m, (I2, _t, args) => Math[m].apply(null, args.map((a) => toNum(a, I2.src))));
      });
      lib.math.random = lib.nat('random', (I2) => I2.rand());

      lib.json = lib.obj({
        stringify: lib.nat('stringify', (I2, _t, args) => I2.jsonStringify(args[0], args[2])),
        parse: lib.nat('parse', (I2, _t, args, node) => {
          try { return I2.fromNative(JSON.parse(toStr(args[0]))); } catch (e) { throw I2.thrown('SyntaxError', e.message, node); }
        }),
      });
    }

    builtinObjectAndArray(lib) {
      lib.objectCtor = lib.nat('Object', (I2, _t, args) => (isObject(args[0]) ? args[0] : I2.alloc(Object.create(null))));
      lib.objectCtor.props.keys = lib.nat('keys', (I2, _t, args) => I2.alloc(Array.isArray(args[0]) ? Object.keys(args[0]) : isPlain(args[0]) ? Object.keys(args[0]) : typeof args[0] === 'string' ? Object.keys(Array.from(args[0])) : []));
      lib.objectCtor.props.values = lib.nat('values', (I2, _t, args) => I2.alloc(Array.isArray(args[0]) ? args[0].slice() : isPlain(args[0]) ? Object.keys(args[0]).map((k) => args[0][k]) : []));
      lib.objectCtor.props.entries = lib.nat('entries', (I2, _t, args) => I2.alloc((isPlain(args[0]) || Array.isArray(args[0]) ? Object.keys(args[0]) : []).map((k) => I2.alloc([k, args[0][k]]))));
      lib.objectCtor.props.assign = lib.nat('assign', (I2, _t, args) => { const t = args[0]; args.slice(1).forEach((s) => { if (isPlain(s)) Object.keys(s).forEach((k) => { t[k] = s[k]; }); }); return t; });
      lib.objectCtor.props.freeze = lib.nat('freeze', (I2, _t, args) => args[0]);

      lib.arrayCtor = lib.nat('Array', (I2, _t, args) => I2.alloc(args.length === 1 && typeof args[0] === 'number' ? new Array(args[0]) : args.slice()), { construct: function* (I2, args) { return I2.alloc(args.length === 1 && typeof args[0] === 'number' ? new Array(args[0]) : args.slice()); } });
      lib.arrayCtor.props.isArray = lib.nat('isArray', (I2, _t, args) => Array.isArray(args[0]));
      lib.arrayCtor.props.from = lib.nat('from', function* (I2, _t, args, node) {
        const src = args[0];
        let arr = Array.isArray(src) || typeof src === 'string' ? Array.from(src) : isPlain(src) && typeof src.length === 'number' ? new Array(src.length).fill(undefined) : [];
        if (isCallable(args[1])) { const out = []; for (let k = 0; k < arr.length; k++) out.push(yield* I2.callValue(args[1], undefined, [arr[k], k], node, { frameName: 'mapFn' })); arr = out; }
        return I2.alloc(arr);
      }, { gen: true });
      lib.arrayCtor.props.of = lib.nat('of', (I2, _t, args) => I2.alloc(args.slice()));
    }
  }

  return InterpreterBuiltinLibrary;
});
