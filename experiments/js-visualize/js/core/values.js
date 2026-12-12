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
(function (JB) {
  'use strict';
  var api = JB.module('pg.jsVisualize.values', function () {
    class Closure {
      constructor(node, env, name, thisVal) {
        this.node = node; this.env = env; this.name = name || '';
        this.isArrow = node.isArrow; this.isAsync = node.isAsync;
        this.thisVal = thisVal;
        this.props = Object.create(null);
      }
    }

    class Native {
      /** impl(interp, thisVal, args, node) — a plain or generator function (opts.gen). */
      constructor(name, impl, opts) {
        this.name = name; this.impl = impl;
        Object.assign(this, { gen: false, frame: false, construct: null, ctorOnly: false }, opts);
        this.props = (opts && opts.props) || Object.create(null);
      }
    }

    class VPromise {
      constructor(id) { this.id = id; this.state = 'pending'; this.value = undefined; this.reactions = []; this.handled = false; this.resolved = false; }
    }

    /** Errors are plain objects tagged here so printing and `instanceof Error` work. */
    const ERRORS = new WeakSet();
    /** [[Prototype]] links for objects created with `new F()`. */
    const PROTO = new WeakMap();

    const isCallable = (v) => v instanceof Closure || v instanceof Native;
    const isObject = (v) => (typeof v === 'object' && v !== null) || isCallable(v);
    const isPlain = (v) => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof VPromise) && !isCallable(v);
    const isError = (v) => isPlain(v) && ERRORS.has(v);

    function makeError(name, message) {
      const e = Object.create(null);
      e.name = name; e.message = String(message);
      ERRORS.add(e);
      return e;
    }

    function typeOf(v) {
      if (v === null) return 'object';
      if (isCallable(v)) return 'function';
      return typeof v;
    }

    /** Kind used by the UI (badges, colours). */
    function kindOf(v) {
      if (v === null) return 'null';
      if (Array.isArray(v)) return 'array';
      if (isCallable(v)) return 'function';
      if (v instanceof VPromise) return 'promise';
      if (isError(v)) return 'error';
      return typeof v;
    }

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

    const IDENT = /^[A-Za-z_$][\w$]*$/;
    const quote = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';

    function fnLabel(fn) {
      if (fn instanceof Native) return 'ƒ ' + fn.name + '()';
      const ps = fn.node.params.map((p) => p.name).concat(fn.node.rest ? ['...' + fn.node.rest] : []).join(', ');
      return (fn.isAsync ? 'async ' : '') + (fn.isArrow ? (fn.name ? 'ƒ ' + fn.name + ' ' : '') + '(' + ps + ') => {…}' : 'ƒ ' + (fn.name || '') + '(' + ps + ')');
    }

    /**
     * Developer-tools style printer.
     * @param v value
     * @param {{ depth?: number, top?: boolean, max?: number, idOf?: (o) => number|null }} [o]
     *   top: strings print raw (console.log("a") shows a, not "a")
     */
    function inspect(v, o, depth, seen) {
      o = o || {};
      depth = depth || 0;
      seen = seen || new Set();
      const maxDepth = o.depth == null ? 2 : o.depth;
      const maxItems = o.max || 12;
      if (typeof v === 'string') return o.top && depth === 0 ? v : quote(v);
      if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
      if (v === undefined || v === null || typeof v !== 'object' && !isCallable(v)) return String(v);
      if (isCallable(v)) return fnLabel(v);
      if (seen.has(v)) return '[Circular]';
      if (v instanceof VPromise) {
        const inner = v.state === 'pending' ? '<pending>' : '<' + v.state + '>: ' + (depth >= maxDepth ? short(v.value) : inspect(v.value, o, depth + 1, seen));
        return 'Promise {' + inner + '}';
      }
      if (isError(v)) return v.message ? v.name + ': ' + v.message : String(v.name);
      if (depth >= maxDepth) return short(v);
      seen.add(v);
      let out;
      if (Array.isArray(v)) {
        const items = [];
        for (let k = 0; k < Math.min(v.length, maxItems); k++) items.push(k in v ? inspect(v[k], o, depth + 1, seen) : '<empty>');
        if (v.length > maxItems) items.push('… ' + (v.length - maxItems) + ' more');
        out = '[' + items.join(', ') + ']';
      } else {
        const keys = Object.keys(v);
        const items = keys.slice(0, maxItems).map((k) => (IDENT.test(k) ? k : quote(k)) + ': ' + inspect(v[k], o, depth + 1, seen));
        if (keys.length > maxItems) items.push('…');
        out = keys.length ? '{' + items.join(', ') + '}' : '{}';
      }
      seen.delete(v);
      return out;
    }

    /** One-word summary used when nesting gets deep: Array(3), {…}, ƒ name(). */
    function short(v) {
      if (Array.isArray(v)) return 'Array(' + v.length + ')';
      if (isCallable(v)) return fnLabel(v);
      if (v instanceof VPromise) return 'Promise';
      if (isError(v)) return v.name;
      if (isObject(v)) return '{…}';
      return inspect(v);
    }

    /** console.log formatting: strings raw, everything else inspected, joined by spaces. */
    const formatArgs = (args) => args.map((a) => inspect(a, { top: true, depth: 3 })).join(' ');

    return { Closure, Native, VPromise, ERRORS, PROTO, isCallable, isObject, isPlain, isError, makeError, typeOf, kindOf, toStr, toPrim, toNum, truthy, looseEq, inspect, short, formatArgs, fnLabel, quote };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
