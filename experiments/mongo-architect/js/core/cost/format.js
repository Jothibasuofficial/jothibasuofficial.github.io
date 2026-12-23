/** Numbers as people read them. */
JB.module('pg.mongoArchitect.parts.CostFormat', () => {
  /** 1234 -> "1,234", 48200 -> "48.2k", 1200000 -> "1.2M". */
  function compact(n) {
    const v = Math.abs(n);
    const fmt = (x, s) => (Math.round(x * 10) / 10).toFixed(x < 10 && x % 1 ? 1 : x >= 100 ? 0 : 1).replace(/\.0$/, '') + s;
    if (v >= 1e9) return (n < 0 ? '-' : '') + fmt(v / 1e9, 'B');
    if (v >= 1e6) return (n < 0 ? '-' : '') + fmt(v / 1e6, 'M');
    if (v >= 1e4) return (n < 0 ? '-' : '') + fmt(v / 1e3, 'k');
    return Math.round(n).toLocaleString('en-US');
  }

  /** Milliseconds for display: "<0.1 ms", "0.4 ms", "37 ms", "1.12 s". */
  function ms(v) {
    if (v < 0.1) return '<0.1 ms';
    if (v < 10) return (Math.round(v * 10) / 10) + ' ms';
    if (v < 1000) return Math.round(v) + ' ms';
    return (Math.round(v / 10) / 100) + ' s';
  }

  return { compact, ms };
});
