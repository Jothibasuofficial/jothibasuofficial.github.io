/** Values as text. */
JB.module('pg.jsVisualize.parts.ValuesInspect', (JB) => {
  const { Native, VPromise, isCallable, isError, isObject } = JB.require('pg.jsVisualize.parts.ValuesTypes');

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

  return { quote, fnLabel, inspect, short, formatArgs };
});
