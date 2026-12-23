/** Values as they appear in memory. */
JB.module('pg.stackVsHeap.parts.TracerFormat', () => {
  const hex = (n) => '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const align = (n, a) => Math.ceil(n / a) * a;

  /** Display a primitive the way a developer would read it. */
  function primDisplay(v, maxString) {
    const t = v === null ? 'null' : typeof v;
    let d;
    if (t === 'string') { const s = v.length > maxString ? v.slice(0, maxString - 1) + '…' : v; d = JSON.stringify(s); }
    else if (t === 'number') d = Object.is(v, -0) ? '-0' : String(v);
    else if (t === 'bigint') d = String(v) + 'n';
    else if (t === 'symbol') d = v.toString();
    else d = String(v);
    return { kind: 'prim', type: t, display: d };
  }

  /** Circular-safe, length-capped text for console output. */
  function formatValue(v, depth) {
    if (typeof v === 'string') return v;
    if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return primDisplay(v, 80).display;
    if (typeof v === 'function') return 'ƒ ' + (v.name || 'anonymous');
    const seen = new WeakSet();
    try {
      const s = JSON.stringify(v, (k, x) => {
        if (typeof x === 'bigint') return String(x) + 'n';
        if (typeof x === 'function') return 'ƒ ' + (x.name || 'anonymous');
        if (x && typeof x === 'object') { if (seen.has(x)) return '[Circular]'; seen.add(x); }
        return x;
      });
      return (s === undefined ? String(v) : s).slice(0, depth || 200);
    } catch (e) { return Object.prototype.toString.call(v); }
  }

  function kindOf(v) {
    if (typeof v === 'function') { try { return /^class[\s{]/.test(Function.prototype.toString.call(v)) ? 'class' : 'function'; } catch (e) { return 'function'; } }
    if (Array.isArray(v)) return 'array';
    if (typeof Map !== 'undefined' && v instanceof Map) return 'map';
    if (typeof Set !== 'undefined' && v instanceof Set) return 'set';
    if (v instanceof Date) return 'date';
    return 'object';
  }

  return { hex, align, primDisplay, formatValue, kindOf };
});
