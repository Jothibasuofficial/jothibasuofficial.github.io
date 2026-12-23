/** Kinds of values the interpreter works with. */
JB.module('pg.jsVisualize.parts.ValuesTypes', () => {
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

  return { Closure, Native, VPromise, ERRORS, PROTO, isCallable, isObject, isPlain, isError, makeError, typeOf, kindOf };
});
