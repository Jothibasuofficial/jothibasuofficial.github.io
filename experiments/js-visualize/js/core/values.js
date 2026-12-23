/**
 * Runtime values of the interpreted program, JS coercion rules and the
 * printers used by console.log and the memory panel.
 *
 * Representation:
 *   primitives      -> native JS primitives
 *   arrays          -> native arrays holding interpreted values
 *   plain objects   -> null-prototype objects (no inherited keys leak in)
 *   functions       -> Closure (user code) or Native (built-ins)
 *   promises        -> VPromise (settled by the interpreter's microtask queue)
 * Pure and DOM-free.
 */
JB.module('pg.jsVisualize.values', (JB) => {
  const { Native, VPromise, isCallable, isError, isObject, Closure, ERRORS, PROTO, isPlain, makeError, typeOf, kindOf } = JB.require('pg.jsVisualize.parts.ValuesTypes');
  const { quote, fnLabel, inspect, short, formatArgs } = JB.require('pg.jsVisualize.parts.ValuesInspect');

  function fnSource(fn, src) {
    if (fn instanceof Native) return 'function ' + fn.name + '() { [native code] }';
    return src ? src.slice(fn.node.start, fn.node.end) : 'function ' + fn.name + '() { … }';
  }

  /** ECMAScript ToString for interpreted values. `src` lets functions print their own source. */
  function toStr(v, src, seen) {
    if (typeof v === 'string') return v;
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    if (typeof v === 'number') return Object.is(v, -0) ? '0' : String(v);
    if (typeof v !== 'object' && !isCallable(v)) return String(v);
    if (Array.isArray(v)) {
      seen = seen || new Set();
      if (seen.has(v)) return '';
      seen.add(v);
      const s = v.map((x) => (x == null ? '' : toStr(x, src, seen))).join(',');
      seen.delete(v);
      return s;
    }
    if (isCallable(v)) return fnSource(v, src);
    if (v instanceof VPromise) return '[object Promise]';
    if (isError(v)) return v.message ? v.name + ': ' + v.message : String(v.name);
    return '[object Object]';
  }

  /** ToPrimitive: our objects have no valueOf, so they all become their string form. */
  const toPrim = (v, src) => (isObject(v) ? toStr(v, src) : v);
  const toNum = (v, src) => Number(toPrim(v, src));
  const truthy = (v) => (isObject(v) ? true : !!v);

  function looseEq(a, b, src) {
    const oa = isObject(a), ob = isObject(b);
    if (oa && ob) return a === b;
    if (oa) return b == null ? false : toPrim(a, src) == b; // eslint-disable-line eqeqeq
    if (ob) return a == null ? false : a == toPrim(b, src); // eslint-disable-line eqeqeq
    return a == b; // eslint-disable-line eqeqeq
  }

  return { Closure, Native, VPromise, ERRORS, PROTO, isCallable, isObject, isPlain, isError, makeError, typeOf, kindOf, toStr, toPrim, toNum, truthy, looseEq, inspect, short, formatArgs, fnLabel, quote };
});
