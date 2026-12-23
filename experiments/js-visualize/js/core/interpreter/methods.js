/** Methods of strings, numbers, promises, objects and functions. */
JB.module('pg.jsVisualize.parts.InterpreterMethods', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { Native, VPromise, isCallable, isPlain, toStr, toNum, inspect } = V;
  const InterpreterArrayMethods = JB.require('pg.jsVisualize.parts.InterpreterArrayMethods');

  class InterpreterMethods extends InterpreterArrayMethods {
    buildMethods() {
      const lib = {}; // shared by the steps below
      lib.nat = (name, impl, opts) => new Native(name, impl, opts);
      lib.gen = (name, impl) => new Native(name, impl, { gen: true });
      lib.arr = (I, t, node, name) => { if (!Array.isArray(t)) throw I.thrown('TypeError', 'Array.prototype.' + name + ' called on non-array', node); return t; };
      lib.cb = (I, f, name, node) => { if (!isCallable(f)) throw I.thrown('TypeError', inspect(f) + ' is not a function', node); return f; };
      lib.call = (I, f, args, node) => I.callValue(f, undefined, args, node, { frameName: 'callback' });
      lib.S = (I, v) => toStr(v, I.src);
      this.arrayMethods(lib);
      this.arrayCallbacks(lib);
      this.stringMethods(lib);
      this.otherMethods(lib);

      return { array: lib.array, string: lib.string, number: lib.number, promise: lib.promise, object: lib.object, fn: lib.fn };
    }

    stringMethods(lib) {
      lib.string = Object.create(null);
      const strM = (name, fn) => { lib.string[name] = lib.nat(name, (I, t, a) => fn(I, String(t), a)); };
      strM('toUpperCase', (I, s) => s.toUpperCase());
      strM('toLowerCase', (I, s) => s.toLowerCase());
      strM('trim', (I, s) => s.trim());
      strM('trimStart', (I, s) => s.trimStart());
      strM('trimEnd', (I, s) => s.trimEnd());
      strM('includes', (I, s, a) => s.includes(lib.S(I, a[0]), a[1]));
      strM('startsWith', (I, s, a) => s.startsWith(lib.S(I, a[0])));
      strM('endsWith', (I, s, a) => s.endsWith(lib.S(I, a[0])));
      strM('indexOf', (I, s, a) => s.indexOf(lib.S(I, a[0]), a[1]));
      strM('slice', (I, s, a) => s.slice(a[0], a[1]));
      strM('substring', (I, s, a) => s.substring(a[0], a[1]));
      strM('charAt', (I, s, a) => s.charAt(a[0] || 0));
      strM('at', (I, s, a) => { const k = toNum(a[0]); return s[k < 0 ? s.length + k : k]; });
      strM('split', (I, s, a) => I.alloc(a[0] === undefined ? [s] : s.split(lib.S(I, a[0]), a[1])));
      strM('padStart', (I, s, a) => s.padStart(toNum(a[0]), a[1] === undefined ? ' ' : lib.S(I, a[1])));
      strM('padEnd', (I, s, a) => s.padEnd(toNum(a[0]), a[1] === undefined ? ' ' : lib.S(I, a[1])));
      strM('repeat', (I, s, a) => s.repeat(toNum(a[0])));
      strM('replace', (I, s, a) => s.replace(lib.S(I, a[0]), () => lib.S(I, a[1])));
      strM('replaceAll', (I, s, a) => s.split(lib.S(I, a[0])).join(lib.S(I, a[1])));
      strM('concat', (I, s, a) => s.concat.apply(s, a.map((x) => lib.S(I, x))));
      strM('toString', (I, s) => s);
    }

    otherMethods(lib) {
      lib.number = Object.create(null);
      lib.number.toFixed = lib.nat('toFixed', (I, t, a) => Number(t).toFixed(a[0] || 0));
      lib.number.toString = lib.nat('toString', (I, t, a) => (typeof t === 'number' ? t.toString(a[0] || 10) : String(t)));

      lib.promise = Object.create(null);
      const thenLike = (method) => lib.nat(method, (I, t, a, n) => {
        if (!(t instanceof VPromise)) throw I.thrown('TypeError', 'Method Promise.prototype.' + method + ' called on incompatible receiver ' + inspect(t), n);
        return I.registerThen(t, method, a, n);
      }, { frame: true, frameName: 'promise.' + method });
      lib.promise.then = thenLike('then');
      lib.promise.catch = thenLike('catch');
      lib.promise.finally = thenLike('finally');

      lib.object = Object.create(null);
      lib.object.hasOwnProperty = lib.nat('hasOwnProperty', (I, t, a) => isPlain(t) && Object.prototype.hasOwnProperty.call(t, I.propKey(a[0])));
      lib.object.toString = lib.nat('toString', (I, t) => lib.S(I, t));

      lib.fn = Object.create(null);
      lib.fn.call = lib.gen('call', function* (I, t, a, n) { return yield* I.callValue(t, a[0], a.slice(1), n, {}); });
      lib.fn.apply = lib.gen('apply', function* (I, t, a, n) { return yield* I.callValue(t, a[0], Array.isArray(a[1]) ? a[1] : [], n, {}); });
      lib.fn.bind = lib.nat('bind', (I, t, a) => {
        const target = t, bound = a[0], pre = a.slice(1);
        const b = new Native('bound ' + (target.name || ''), function* (I2, _t, args, n) { return yield* I2.callValue(target, bound, pre.concat(args), n, {}); }, { gen: true });
        return I.alloc(b);
      });
      lib.fn.toString = lib.nat('toString', (I, t) => lib.S(I, t));
    }
  }

  return InterpreterMethods;
});
