/** Array.prototype. */
JB.module('pg.jsVisualize.parts.InterpreterArrayMethods', (JB) => {
  const V = JB.require('pg.jsVisualize.values');
  const { isCallable, toNum, truthy } = V;
  const InterpreterJson = JB.require('pg.jsVisualize.parts.InterpreterJson');

  class InterpreterArrayMethods extends InterpreterJson {
    arrayMethods(lib) {
      lib.array = Object.create(null);
      lib.array.push = lib.nat('push', (I, t, a, n) => lib.arr(I, t, n, 'push').push.apply(t, a));
      lib.array.pop = lib.nat('pop', (I, t, a, n) => lib.arr(I, t, n, 'pop').pop());
      lib.array.shift = lib.nat('shift', (I, t, a, n) => lib.arr(I, t, n, 'shift').shift());
      lib.array.unshift = lib.nat('unshift', (I, t, a, n) => lib.arr(I, t, n, 'unshift').unshift.apply(t, a));
      lib.array.join = lib.nat('join', (I, t, a, n) => lib.arr(I, t, n, 'join').map((x) => (x == null ? '' : lib.S(I, x))).join(a[0] === undefined ? ',' : lib.S(I, a[0])));
      lib.array.indexOf = lib.nat('indexOf', (I, t, a, n) => lib.arr(I, t, n, 'indexOf').indexOf(a[0], a[1]));
      lib.array.lastIndexOf = lib.nat('lastIndexOf', (I, t, a, n) => lib.arr(I, t, n, 'lastIndexOf').lastIndexOf(a[0]));
      lib.array.includes = lib.nat('includes', (I, t, a, n) => lib.arr(I, t, n, 'includes').includes(a[0], a[1]));
      lib.array.slice = lib.nat('slice', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'slice').slice(a[0], a[1])));
      lib.array.splice = lib.nat('splice', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'splice').splice.apply(t, a.length ? [toNum(a[0]), a.length > 1 ? toNum(a[1]) : t.length].concat(a.slice(2)) : [])));
      lib.array.concat = lib.nat('concat', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'concat').concat.apply(t, a)));
      lib.array.reverse = lib.nat('reverse', (I, t, a, n) => lib.arr(I, t, n, 'reverse').reverse());
      lib.array.fill = lib.nat('fill', (I, t, a, n) => lib.arr(I, t, n, 'fill').fill(a[0], a[1], a[2]));
      lib.array.at = lib.nat('at', (I, t, a, n) => { const k = toNum(a[0]); return lib.arr(I, t, n, 'at')[k < 0 ? t.length + k : k]; });
      lib.array.toString = lib.nat('toString', (I, t) => lib.S(I, t));
      lib.array.flat = lib.nat('flat', (I, t, a, n) => I.alloc(lib.arr(I, t, n, 'flat').flat(a[0] === undefined ? 1 : toNum(a[0]))));
    }

    arrayCallbacks(lib) {
      lib.array.forEach = lib.gen('forEach', function* (I, t, a, n) { lib.arr(I, t, n, 'forEach'); const f = lib.cb(I, a[0], 'forEach', n); for (let k = 0; k < t.length; k++) if (k in t) yield* lib.call(I, f, [t[k], k, t], n); return undefined; });
      lib.array.map = lib.gen('map', function* (I, t, a, n) { lib.arr(I, t, n, 'map'); const f = lib.cb(I, a[0], 'map', n); const out = I.alloc(new Array(t.length)); for (let k = 0; k < t.length; k++) if (k in t) out[k] = yield* lib.call(I, f, [t[k], k, t], n); return out; });
      lib.array.filter = lib.gen('filter', function* (I, t, a, n) { lib.arr(I, t, n, 'filter'); const f = lib.cb(I, a[0], 'filter', n); const out = I.alloc([]); for (let k = 0; k < t.length; k++) if (k in t && truthy(yield* lib.call(I, f, [t[k], k, t], n))) out.push(t[k]); return out; });
      lib.array.find = lib.gen('find', function* (I, t, a, n) { lib.arr(I, t, n, 'find'); const f = lib.cb(I, a[0], 'find', n); for (let k = 0; k < t.length; k++) if (truthy(yield* lib.call(I, f, [t[k], k, t], n))) return t[k]; return undefined; });
      lib.array.findIndex = lib.gen('findIndex', function* (I, t, a, n) { lib.arr(I, t, n, 'findIndex'); const f = lib.cb(I, a[0], 'findIndex', n); for (let k = 0; k < t.length; k++) if (truthy(yield* lib.call(I, f, [t[k], k, t], n))) return k; return -1; });
      lib.array.some = lib.gen('some', function* (I, t, a, n) { lib.arr(I, t, n, 'some'); const f = lib.cb(I, a[0], 'some', n); for (let k = 0; k < t.length; k++) if (truthy(yield* lib.call(I, f, [t[k], k, t], n))) return true; return false; });
      lib.array.every = lib.gen('every', function* (I, t, a, n) { lib.arr(I, t, n, 'every'); const f = lib.cb(I, a[0], 'every', n); for (let k = 0; k < t.length; k++) if (!truthy(yield* lib.call(I, f, [t[k], k, t], n))) return false; return true; });
      lib.array.reduce = lib.gen('reduce', function* (I, t, a, n) {
        lib.arr(I, t, n, 'reduce'); const f = lib.cb(I, a[0], 'reduce', n);
        let k = 0, acc;
        if (a.length > 1) acc = a[1]; else { if (!t.length) throw I.thrown('TypeError', 'Reduce of empty array with no initial value', n); acc = t[0]; k = 1; }
        for (; k < t.length; k++) acc = yield* lib.call(I, f, [acc, t[k], k, t], n);
        return acc;
      });
      lib.array.sort = lib.gen('sort', function* (I, t, a, n) {
        lib.arr(I, t, n, 'sort');
        const f = a[0];
        // insertion sort so a user comparator runs through the interpreter (stable, like V8's TimSort)
        for (let k = 1; k < t.length; k++) {
          const x = t[k]; let j = k - 1;
          for (; j >= 0; j--) {
            const c = isCallable(f) ? toNum(yield* lib.call(I, f, [t[j], x], n)) : (lib.S(I, t[j]) > lib.S(I, x) ? 1 : -1);
            if (c > 0) t[j + 1] = t[j]; else break;
          }
          t[j + 1] = x;
        }
        return t;
      });
    }
  }

  return InterpreterArrayMethods;
});
